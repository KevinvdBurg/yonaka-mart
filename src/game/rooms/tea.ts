// Tea room. Two names, two cups, and you get to be the one who isn't talking.
import { served } from './guests.ts'
import { promise, type Ctx, type Room, type Thing } from './kit.ts'
import type { State } from '../story/engine.ts'

type Line = [who: string, text: string]
type Talk = { if?: (s: State) => boolean; lines: Line[]; /** What one of them says about it later. */ word: [who: string, text: string] }
/** Keyed by the two of them in alphabetical order. */
export const talks: Record<string, Talk> = {
  'granny+kappa': { lines: [
    ['granny', 'I know you. You had my shoe. 1951, by the second stone.'], ['kappa', 'The river finds many shoes.'], ['granny', 'It was a left one, dear.'], ['kappa', '...It was too small.'], ['granny', 'Did you keep it?'], ['kappa', 'There is a family of trout in it. They are very settled.'],
  ], word: ['granny', 'He\'s offered me the shoe back, dear. I said let the fish have it.'] },
  'kitsune+tanuki': { if: (s) => s.night >= 8, lines: [
    ['tanuki', 'I didn\'t know it was you. The name was the wrong way round.'], ['kitsune', 'You read it aloud, and then you sat down.'], ['tanuki', 'Did I? Brave of me.'], ['kitsune', 'You are sitting on your hat.'], ['_', 'He gets up. It isn\'t his hat. It\'s hers.'], ['kitsune', 'Keep it warm, then.'],
  ], word: ['tanuki', 'I had tea with her. An HOUR. Nobody was cursed. I\'ve checked everywhere.'] },
  'noppera+student': { lines: [
    ['student', 'Can I ask you something? You can say no. Well, you can\'t. You can wave no.'], ['_', 'He waves yes.'], ['student', 'Do you ever get told you look tired? Because I get told that all the time.'], ['_', 'He thinks about it. He takes the pencil and draws two bags under where his eyes would be.'], ['student', 'Oh, that\'s REALLY good.'],
  ], word: ['student', 'He drew me. He gave me a face and everything. I look so awake.'] },
  'nurse+taxi': { lines: [
    ['taxi', 'You\'re the one who falls asleep before the bridge.'], ['nurse', 'I have never fallen asleep in a taxi.'], ['taxi', 'You say "next patient" when I brake.'], ['nurse', '...What do you do?'], ['taxi', 'I say I\'m feeling much better, thank you.'],
  ], word: ['nurse', 'It turns out I\'ve been discharging that taxi driver every night for two years.'] },
  'baker+hitotsume': { lines: [
    ['hitotsume', 'I make tofu. Nobody orders it.'], ['baker', 'I make bread. They order it, and then they ask for it sliced.'], ['hitotsume', 'Do you want some tofu?'], ['baker', '...What does it do in an oven?'], ['hitotsume', 'I don\'t know. Nobody\'s ever asked it.'],
  ], word: ['baker', 'I\'ve put tofu in a loaf. The boy cried. I think it was good crying. There\'s only the one eye to go by.'] },
  'singer+yamabiko': { lines: [
    ['singer', 'They tell me you do harmonies, love.'], ['yamabiko', '...Harmonies, love. ...love...'], ['singer', 'No, dear, you come in AFTER me. ...Oh. You do.'], ['_', 'She hums four notes. They come back lower, and about a mile wide.'], ['singer', 'Where were you in 1978?'], ['yamabiko', '...1978. ...on the hill...'],
  ], word: ['singer', 'I\'ve found my backing group, love. He has to stand outside.'] },
  'lanternghost+office': { if: (s) => !s.facts.lantern_met, lines: [
    ['_', 'The lantern sees who\'s coming, hangs itself on the beam, and holds its breath.'], ['office', 'I must be early. Nice lamp.'], ['_', 'The lamp gets brighter.'], ['office', 'I used to have one like that over my desk. I did my best work under it.'], ['_', 'The lamp is now extremely bright.'],
  ], word: ['office', 'Nobody came, upstairs. I had a very pleasant time. I\'d like to know where you bought that lamp.'] },
  'granny+urashima': { if: (s) => s.night >= 4, lines: [
    ['urashima', 'Do you know the ferry? The white one. I\'ll get the six o\'clock.'], ['granny', 'I was sick on that ferry, dear. On my honeymoon.'], ['urashima', 'It\'s a brand new ferry.'], ['granny', 'It was, dear. So was he.'], ['_', 'She gives him half her biscuit. He puts it in his pocket, for somebody at home.'],
  ], word: ['granny', 'That young man\'s got beautiful manners. Nobody\'s made manners like that since they stopped the ferry.'] },
  'inspector+tanuki': { if: (s) => s.night >= 6, lines: [
    ['tanuki', 'Madam. We meet again. Would you like a leaflet?'], ['inspector', 'I still have the first one. I pressed it.'], ['tanuki', 'You... kept it?'], ['inspector', 'It was filed under correspondence. It\'s the only thing in there that isn\'t from us.'], ['_', 'He gives her another. He writes "WITH THANKS" on it first.'],
  ], word: ['inspector', 'I\'ve been given a second leaf. I think that makes it a collection.'] },
  'crane+granny': { if: (s) => !!s.facts.coworker, lines: [
    ['granny', 'Give me your hands, dear. Hm. You\'re a weaver.'], ['crane', 'I was. I\'m trying to do less of it.'], ['granny', 'I knitted forty years. All of it had holes.'], ['crane', 'Where?'], ['granny', 'Where I was talking. You can see every phone call in his grey jumper.'], ['crane', '...I never talked.'],
  ], word: ['granny', 'I\'ve told that girl of yours to drop a stitch now and then. It lets the draught out.'] },
  'futakuchi+teapot': { lines: [
    ['futakuchi', 'What a charming pot. May we?'], ['teapot', 'Sip. Don\'t gulp. I\'ve had gulpers.'], ['_', 'From behind her head: "IS THERE CAKE?"'], ['teapot', 'Who said that?'], ['futakuchi', 'My sister.'], ['teapot', 'Mine\'s a kettle. We don\'t speak either.'],
  ], word: ['futakuchi', 'The teapot asked after us. Both of us, by name. We hadn\'t told it our names.'] },
  'child+futakuchi': { lines: [
    ['child', 'There\'s two of you.'], ['futakuchi', 'People usually whisper that.'], ['child', 'There\'s six of us.'], ['_', 'From behind her head: "SIX? WHO GETS THE LAST ONE?"'], ['child', 'The littlest.'], ['_', 'Nothing comes from behind her head for a while.'],
  ], word: ['futakuchi', 'She left me the last dumpling. She said it was a rule she\'d heard.'] },
  'kappa+yamabiko': { lines: [
    ['kappa', 'You are the one who shouts.'], ['yamabiko', '...The one who shouts. ...who shouts...'], ['kappa', 'I am in the river. It all arrives there. Everything anyone says on that hill.'], ['yamabiko', '...Anyone? ...anyone?'], ['kappa', 'Somebody called for a whole winter. I did not know it was you. I would have answered.'],
  ], word: ['kappa', 'If you hear shouting from the river at night, that is a private conversation.'] },
}
/** For everybody else. Nobody has to have a conversation. */
export const quiet = [
  'They both reach for the same cup. After that they take turns.',
  'They talk about the rain. It turns out they agree about the rain.',
  'One of them folds a paper napkin into a boat. The other takes it home.',
  'There\'s one cup left in the pot. The pot crosses the table six times.',
  'Neither of them says a word until the cups are empty. Then they both say "Well."',
  'They\'ve pulled their cushions round to face the window. You can only see the backs of their heads.',
  'They compare shoes. It takes the whole pot.',
]
export const pairOf = (a: string, b: string) => [a, b].sort().join('+')
const cannot = new Set(['beto', 'forgotten', 'clerk', 'kasa', 'zashiki'])
export const guests = (c: Ctx) => served(c.s, c.book).filter((x) => !cannot.has(x))
const ready = (c: Ctx, pair: string) => { const k = talks[pair]; return !!k && !c.t.tea.heard.includes(pair) && (!k.if || k.if(c.s)) }
/** Six names on the rack: first the ones who have something to say to each other. */
export function rack(c: Ctx): string[] {
  const here = guests(c), pairs = Object.keys(talks).filter((p) => ready(c, p)).map((p) => p.split('+')).filter((p) => p.every((x) => here.includes(x)))
  const rest = here.slice(); for (let i = 0; i < c.key % Math.max(1, rest.length); i++) rest.push(rest.shift()!)
  return [...new Set([...pairs.flat(), ...rest])].slice(0, 6)
}
/** The names as they hung this evening: they stay on the rail, in the same order, when the cups are empty. */
const hung = new WeakMap<object, { key: number; names: string[] }>()
function rail(c: Ctx, again: boolean) {
  const was = hung.get(c.t); if (!again && was?.key === c.key) return was.names
  const names = rack(c); hung.set(c.t, { key: c.key, names }); return names
}
export const tea: Room = {
  id: 'tea',
  things(c) {
    const t = c.t.tea, done = t.key === c.key, out: Thing[] = [], both = !!t.a && !!t.b, poured = t.line >= 0
    const names = rail(c, !done && !poured)
    if (!done && !poured) names.forEach((who, i) => {
      const at = t.a === who ? 'mark1' : t.b === who ? 'mark2' : null, name = title(who)
      out.push({ id: 'name-' + who, spot: at ?? 'strip' + (i + 1), look: { face: who }, start: 'pick',
        label: at ? `Hang ${name} back` : both ? null : `Invite ${name}`, act: () => { if (t.a === who) t.a = ''; else if (t.b === who) t.b = ''; else if (!t.a) t.a = who; else t.b = who } })
    })
    if (poured) [t.a, t.b].forEach((who, i) => out.push({ id: 'name-' + who, spot: 'mark' + (i + 1), look: { face: who } }))
    if (done || poured) names.forEach((who, i) => { if (!(poured && (who === t.a || who === t.b))) out.push({ id: 'name-' + who, spot: 'strip' + (i + 1), look: { face: who } }) }) // only to look at
    const u = c.held('kettle')
    out.push({ id: 'kettle', spot: 'kettle', look: { prop: 'tea_kettle' }, off: [0, 0.12 * u, 0], turn: [0, 0, c.still ? 0 : -0.5 * u], label: both && !poured && !done ? 'Pour two cups' : null, hold: 1.4, start: 'pour', done: 'cup', act: async (c) => { t.line = 0; c.save(); await listen(c) } })
    for (const i of [1, 2, 3]) out.push({ id: 'cup' + i, spot: 'cup' + i, look: { prop: poured || done ? 'tea_cup' : 'tea_empty' }, turn: [0, i * 2, 0] })
    return out
  },
  /** They went on talking if you left in the middle. */
  async enter(c) { if (c.t.tea.line >= 0) await listen(c) },
}
async function listen(c: Ctx) {
  const t = c.t.tea, pair = pairOf(t.a, t.b), [a, b] = [t.a, t.b], good = ready(c, pair)
  const lines: Line[] = good ? talks[pair]!.lines : [['_', quiet[(hash(pair) + t.count) % quiet.length]!]]
  await Promise.all([c.guest(a, 'seat1'), c.guest(b, 'seat2')]); await c.wait(0.8)
  while (t.line < lines.length) { const [who, text] = lines[t.line]!; await c.say(who, who === '_' ? `(${text})` : text); t.line++; c.save() }
  if (good) { t.heard.push(pair); promise(c, talks[pair]!.word[0], 'tea.' + pair) }
  t.key = c.key; t.count++; t.a = t.b = ''; t.line = -1; c.save()
  await c.wait(1.2); await Promise.all([c.guest(a, null), c.guest(b, null)])
}
const hash = (x: string) => [...x].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7)
const titles: Record<string, string> = { office: 'the office worker', student: 'the student', granny: 'the old woman', nurse: 'the nurse', baker: 'the baker', taxi: 'the taxi driver', singer: 'the singer', inspector: 'the inspector', child: 'the child in yellow', crane: 'the coworker', futakuchi: 'the lady with the long hair', hitotsume: 'the one-eyed boy', kappa: 'the kappa', kitsune: 'the fox lady', lanternghost: 'the lantern', noppera: 'the faceless gentleman', tanuki: 'the tanuki', teapot: 'the teapot', urashima: 'the fisherman', yamabiko: 'Yamabiko' }
export const title = (who: string) => titles[who] ?? who
tea.words = Object.fromEntries(Object.entries(talks).map(([p, k]) => ['tea.' + p, { text: k.word[1] }]))
