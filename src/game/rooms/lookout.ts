// Lookout. Pull the cord and the paper lamps light one after another, each with somebody's shape in it.
import { coming, served } from './guests.ts'
import type { Ctx, Room, Thing } from './kit.ts'

export type Lamp = { who: string; kind: 'guest' | 'maybe' | 'empty' | 'passer' }
const LAMPS = 12, paper = ['#f2a05a', '#e8705a', '#f0c25c', '#9fc58a', '#86b7cf', '#d99bb8']
/** Straight from the script of the evening ahead. The night after the last one, it is everybody. */
export function lamps(c: Ctx): Lamp[] {
  if (c.key > 14) return served(c.s, c.book).slice(0, LAMPS).map((who) => ({ who, kind: 'guest' as const }))
  const n = coming(c.book, c.s, c.key)
  return [
    ...n.sure.map((who) => ({ who, kind: who === 'forgotten' || who === 'beto' ? 'empty' as const : 'guest' as const })),
    ...n.maybe.map((who) => ({ who, kind: 'maybe' as const })),
    ...Array.from({ length: n.passers }, () => ({ who: '', kind: 'passer' as const })),
  ].slice(0, LAMPS)
}
export const lookout: Room = {
  id: 'lookout',
  things(c) {
    const l = c.t.lookout, row = lamps(c), lit = l.key === c.key ? l.lit : 0, u = c.held('cord'), out: Thing[] = []
    const over = l.key === c.key && lit >= row.length
    out.push({ id: 'cord', spot: 'cord', look: { shape: 'cord' }, off: [0, -0.16 * u, 0], label: over ? null : 'Pull the cord', hold: 0.7, start: 'cloth', done: 'latch', act: (c) => light(c) })
    for (let i = 0; i < LAMPS; i++) {
      const x = row[i], on = !!x && i < lit
      out.push({ id: 'lamp' + i, spot: 'lamp' + (i + 1), look: { shape: (!on ? 'lamp' : x.kind === 'maybe' ? 'lamp-dim' : 'lamp-lit') + (i < 7 ? '' : '-low'), ...(on ? { tint: x.who ? paper[(x.who.charCodeAt(0) + x.who.length * 3) % paper.length]! : '#f3dca6' } : {}) }, size: x?.kind === 'passer' ? 0.72 : 1 })
      if (on && (x.kind === 'guest' || x.kind === 'maybe')) out.push({ id: 'who' + i, spot: 'lamp' + (i + 1), look: { shadow: x.who, high: 0.13 }, off: [0, (i < 7 ? 0 : -0.36) - 0.235, -0.105] })
    }
    // one burnt match for every evening you looked ahead
    for (let i = 0; i < Math.min(7, l.count); i++) out.push({ id: 'match' + i, spot: 'saucer', look: { shape: 'match' }, off: [0.012 * Math.sin(i * 5), 0.004 * i, 0.012 * Math.cos(i * 3)], turn: [0, i * 1.7, 0] })
    return out
  },
}
async function light(c: Ctx) {
  const l = c.t.lookout, row = lamps(c)
  if (l.key !== c.key) { l.key = c.key; l.lit = 0; l.count++; c.save() }
  if (!row.length) { await c.wait(0.8); await c.say('_', '(You pull it again. It isn\'t broken.)'); return }
  while (l.lit < row.length) { l.lit++; c.sound('match'); c.save(); await c.wait(c.still ? 0.15 : 0.42) }
  if (c.key > 14) await c.say('_', '(They all light. The cord comes off in your hand.)')
  else if (row.some((x) => x.who === 'forgotten')) await c.say('_', '(One of them is lit and has nobody in it. It\'s the same size as the others.)')
}
