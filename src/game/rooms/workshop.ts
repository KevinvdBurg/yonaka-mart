// Workshop. MENDING. PAY WHAT YOU REMEMBER. Three careful moves; let go too soon and it slips back.
import { soonest } from './guests.ts'
import { promise, type Ctx, type Room, type Thing } from './kit.ts'

type Move = { label: string; /** What the hand brings. */ part?: string; done: 'put' | 'latch' | 'cloth' | 'success' | 'stamp' }
type Job = { who: string; prop: string; from?: number; ticket: string; moves: [Move, Move, Move]; after: string; word: string; yen: number }
export const jobs: Record<string, Job> = {
  fan: { who: 'granny', prop: 'fan_paper', ticket: '(The ticket says "Fan. Danced on.")', moves: [{ label: 'Straighten the rib', done: 'latch' }, { label: 'Tape the paper', part: 'tape', done: 'put' }, { label: 'Open and shut it', done: 'cloth' }],
    after: '(It opens. There\'s a footprint on the back, a small one, in dance position three.)', word: 'It opens, dear! I can\'t pay you much. I remember a boy who couldn\'t dance either. There. That\'s him, that\'s yours.', yen: 150 },
  mask: { who: 'tanuki', prop: 'mask_paper', ticket: '(The ticket says "Fox mask. One ear. NOT MINE.")', moves: [{ label: 'Fit the ear', done: 'put' }, { label: 'Tape it from behind', part: 'tape', done: 'put' }, { label: 'Press it down', done: 'latch' }],
    after: '(Both ears. Inside, where the forehead goes, somebody has written BE CHARMING.)', word: 'You mended the mask! I was going to wear it to scare her. Then I\'d have been two foxes short of a plan. Here. Coins. Round ones.', yen: 200 },
  radio: { who: 'taxi', prop: 'buy_radio', ticket: '(The ticket says "Out of my cab. Only gets Osaka, and only when I\'m going there.")', moves: [{ label: 'Turn it over', done: 'put' }, { label: 'Change the batteries', part: 'batteries', done: 'latch' }, { label: 'Tune it', done: 'success' }],
    after: '(A voice gives the weather for Osaka. It\'s fine there.)', word: 'The radio gets the football now. We lost. It\'s wonderful. I remember a fare who paid me in plums, so that\'s what I\'m basing this on.', yen: 200 },
  tape: { who: 'singer', prop: 'cassette', ticket: '(The ticket says "Eaten by a machine. Side one, second verse.")', moves: [{ label: 'Ease the tape out', done: 'cloth' }, { label: 'Smooth the crease', part: 'brush', done: 'put' }, { label: 'Wind it back', done: 'latch' }],
    after: '(There\'s a wobble left in the second verse. It sounds like laughing.)', word: 'You left the wobble in, love. I\'d forgotten. The drummer had fallen off his stool. That\'s worth more than this.', yen: 150 },
  spoke: { who: 'inspector', prop: 'umbrella_blue', ticket: '(The ticket has eleven boxes. In the one for "cause of damage" it says "sat on, during form".)', moves: [{ label: 'Bend the spoke back', done: 'latch' }, { label: 'Sew the corner', part: 'needle_kit', done: 'cloth' }, { label: 'Open it, slowly', done: 'cloth' }],
    after: '(It goes up. It has a small label on the inside: IF FOUND, IT IS PROBABLY RAINING ON ME.)', word: 'My umbrella opens. The sign says to pay what I remember. I remember my first day. I had a sandwich. I\'ve worked out what it cost.', yen: 180 },
  clock: { who: 'nurse', prop: 'buy_clock', ticket: '(The ticket says "Ward clock. Stops at ten to four. So does everybody.")', moves: [{ label: 'Open the back', done: 'latch' }, { label: 'Clear the wheels', part: 'brush', done: 'put' }, { label: 'Wind it', part: 'key', done: 'success' }],
    after: '(It ticks. There was a biscuit crumb in it the size of a biscuit.)', word: 'The ward clock goes. It got to four o\'clock last night and everybody clapped. Here, they had a collection.', yen: 200 },
  ladle: { who: 'futakuchi', prop: 'ladle', from: 12, ticket: '(The ticket says "Sorry about this as well.")', moves: [{ label: 'Bend it straight', done: 'latch' }, { label: 'Tap out the dent', part: 'soap', done: 'stamp' }, { label: 'Hang it by the hook', done: 'put' }],
    after: '(It\'s nearly a ladle again. There are two sets of tooth marks. They don\'t match.)', word: 'You found the ladle. We weren\'t going to say. One of us remembers it being bent already, and one of us is lying.', yen: 150 },
}
const met = (c: Ctx, who: string) => Object.keys(c.s.stats).some((k) => /^(came|met)\./.test(k) && k.endsWith('.' + who))
export function onBench(c: Ctx): string | null {
  const w = c.t.workshop; if (w.job && jobs[w.job]) return w.job; if (w.key === c.key) return null
  const open = Object.entries(jobs).filter(([id, j]) => !w.mended.includes(id) && c.key >= (j.from ?? 0) && met(c, j.who))
  const who = soonest(c.book, c.s, c.key, open.map(([, j]) => j.who))
  return open.find(([, j]) => j.who === who)?.[0] ?? null
}
export const workshop: Room = {
  id: 'workshop',
  things(c) {
    const w = c.t.workshop, id = onBench(c), out: Thing[] = []
    if (id) {
      const j = jobs[id]!, m = j.moves[w.step], u = c.held('bench'), bent = (3 - w.step - u) / 3
      out.push({ id: 'broken', spot: 'bench', look: { prop: j.prop }, off: [0.03 * bent, 0, 0], turn: [0.12 * bent, 0.35 * bent, 0.42 * bent] })
      if (m) {
        out.push({ id: 'bench', spot: 'bench', look: null, wide: 1.4, label: m.label, hold: 1.2, start: 'pick', done: m.done, act: (c) => move(c, id) })
        if (m.part) out.push({ id: 'part', spot: 'tool', look: { prop: m.part }, off: [0.42 * u, 0.1 * Math.sin(u * Math.PI), 0], turn: [0, c.still ? 0 : u * 2.4, 0] })
      }
      out.push({ id: 'note', spot: 'note', look: { shape: 'ticket' }, label: 'Read the ticket', start: 'page', act: (c) => c.say('_', j.ticket) })
    }
    // until its owner has fetched it, a mended thing stands on the shelf; its ticket stays for good
    let waits = 0
    w.mended.forEach((x, i) => { const j = jobs[x]; if (!j) return
      out.push({ id: 'ticket-' + x, spot: 'ticket' + (i + 1), look: { shape: 'ticket-done' }, turn: [0, 0, 0.14 * Math.sin(i * 4 + 1)] })
      if (c.t.words.some((k) => k.id === 'mend.' + x) && waits < 3) out.push({ id: 'shelf-' + x, spot: 'shelf' + ++waits, look: { prop: j.prop } }) })
    return out
  },
}
async function move(c: Ctx, id: string) {
  const w = c.t.workshop; w.job = id; w.step++
  if (w.step < 3) return
  w.key = c.key; w.job = ''; w.step = 0; w.mended.push(id); promise(c, jobs[id]!.who, 'mend.' + id)
  c.save(); await c.say('_', jobs[id]!.after)
}
workshop.words = Object.fromEntries(Object.entries(jobs).map(([id, j]) => ['mend.' + id, { text: j.word, yen: j.yen }]))
