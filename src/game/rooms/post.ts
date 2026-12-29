// Night post. One card a night through the slot to 1978. What comes back is in the pigeonhole the next time.
import { promise, turnBy, type Ctx, type Room, type Thing } from './kit.ts'

type Card = { to: string; /** The picture on it. */ picture: string; text: string; answer: string; if?: (c: Ctx) => boolean; word?: [who: string, text: string, yen?: number] }
const met = (c: Ctx, who: string) => Object.keys(c.s.stats).some((k) => /^(came|met)\./.test(k) && k.endsWith('.' + who))
export const cards: Record<string, Card> = {
  dinner: { to: 'the house by the ferry', picture: 'postcard_ferry', if: (c) => c.s.facts.ura_end === 'letter', text: '"To the house by the ferry. Was there any mackerel left?"',
    answer: '"There was. The cat had it. We told her it was his, and she said she knew."', word: ['urashima', 'They wrote again! About a cat. We haven\'t got a cat. ...We must have got a cat.'] },
  bridge: { to: 'the house by the ferry', picture: 'postcard', if: (c) => c.s.facts.ura_end === 'sit', text: '"To the house by the ferry. He bought you this. It\'s the mountains."',
    answer: '"It came. It has no writing on it, so we knew it was from him. It\'s over the stove."', word: ['urashima', 'I thought I\'d lost that postcard. You sent it? Good. I still wouldn\'t know what to put.'] },
  clerk: { to: 'the new clerk', picture: 'postcard_shop', text: '"To the new clerk, second night. Someone will come in around four."',
    answer: '"Who is this? Somebody did. She wanted the one with the knot. I hadn\'t got the hang of knots, so she showed me."', word: ['granny', 'I taught a clerk here to tie kombu once, dear. In \'78. All thumbs. I can\'t think of the name, but I remember the thumbs.'] },
  knot: { to: 'the man who ties the kombu', picture: 'postcard_bridge', if: (c) => met(c, 'granny'), text: '"To the man who ties the kombu. She says they\'re loose."',
    answer: '"They\'re loose so she can get her teeth in. Don\'t tell her that\'s why."', word: ['granny', 'Give me the loose one tonight, dear. I had a dream about him. He was being rude about my teeth.', 100] },
  singer: { to: 'a singer', picture: 'postcard_light', if: (c) => met(c, 'singer'), text: '"To the singer. They\'ll play it in lifts. People will miss their floor."',
    answer: '"Dear stranger, I was about to give up and go into insurance. Which lift?"', word: ['singer', 'I got a card once, love, before the record came out. No name on it. It\'s why there was a record.', 150] },
  office: { to: 'head office', picture: 'postcard_town', if: (c) => met(c, 'inspector'), text: '"To head office. Does Branch 0 exist?"',
    answer: '"We thank you for your question. A colleague is on her way to look. She left this morning, on foot."', word: ['inspector', 'I found a card in the archive. 1978. It asks if you exist. Somebody has written "ask the inspector" on it. There wasn\'t an inspector.'] },
}
/** The model of a card, on the desk and in the hand. */
export const cardProp = (id: string) => cards[id]?.picture ?? 'postcard'
const unsent = (c: Ctx, too?: string) => turnBy(Object.keys(cards).filter((id) => (id === too || !c.t.post.sent.some((x) => x.id === id)) && (!cards[id]!.if || cards[id]!.if!(c))), 0).slice(0, 3)
export const answered = (c: Ctx) => c.t.post.sent.filter((x) => x.key < c.key && cards[x.id] && !c.t.post.read.includes(x.id)).map((x) => x.id)
export const post: Room = {
  id: 'post',
  things(c) {
    const p = c.t.post, out: Thing[] = [], done = p.key === c.key, u = c.held('slot')
    // once one has gone the others stay on the desk where they lay, for another night
    const gone = done ? p.sent.find((x) => x.key === c.key)?.id : undefined
    unsent(c, gone).forEach((id, i) => { if (p.card !== id && id !== gone) out.push({ id: 'card-' + id, spot: 'card' + (i + 1), look: { prop: cardProp(id) }, ...(done ? {} : { label: `Take the card for ${cards[id]!.to}`, start: 'page', act: async (c) => { p.card = id; c.save(); await c.say('_', `(${cards[id]!.text})`) } }) }) })
    if (p.card && !done && !answered(c).length) { // the hole takes one thing at a time
      if (u > 0) out.push({ id: 'incoming', spot: 'slot', look: { prop: cardProp(p.card) }, off: [0.24 * (1 - u), -0.08, 0], turn: [0, Math.PI / 2, 0] })
      out.push({ id: 'slot', spot: 'slot', look: null, label: 'Post it', wide: 1.4, hold: 0.8, start: 'cloth', done: 'drop', act: async (c) => { p.sent.push({ id: p.card, key: c.key }); p.key = c.key; p.card = ''; c.save(); if (p.sent.length === 1) await c.say('_', '(It falls for longer than the tower is tall.)') } })
    }
    const back = answered(c)[0]
    if (back) out.push({ id: 'answer', spot: 'hole', look: { prop: 'letter' }, turn: [0, 0.2, 0], label: 'Read the answer', start: 'page', act: async (c) => { const k = cards[back]!; p.read.push(back); if (k.word) promise(c, k.word[0], 'post.' + back); c.save(); await c.say('_', `(Postmarked 1978. ${k.answer})`) } })
    p.read.slice(0, 5).forEach((id, i) => { if (cards[id]) out.push({ id: 'pin-' + id, spot: 'pin' + (i + 1), look: { shape: 'pinned' }, turn: [0, 0, 0.1 * Math.sin(i * 3 + 1)], label: 'Read it again', start: 'page', act: (c) => c.say('_', `(${cards[id]!.answer})`) }) })
    return out
  },
}
post.words = Object.fromEntries(Object.entries(cards).flatMap(([id, k]) => (k.word ? [['post.' + id, { text: k.word[1], ...(k.word[2] ? { yen: k.word[2] } : {}) }]] : [])))
