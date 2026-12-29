// Weaving room. Three rows, there and back, and a cloth to give away.
import type { Room, Thing } from './kit.ts'

export const wools: Record<string, { name: string; tint: string }> = { red: { name: 'red', tint: '#b8392f' }, indigo: { name: 'indigo', tint: '#35508a' }, straw: { name: 'yellow', tint: '#d9a441' } }
export const ROWS = 6 // three there, three back
/** The coworker, once each. She did not leave, whatever you did on the ninth night. */
const crane = {
  open: ['You knocked.', 'It was open.', 'You still knocked.'],
  wait: ['You can come in. It\'s ready now.', 'What is?', 'The room. I wanted to sweep first.'],
  later: ['The left side pulls a little. I used to go round it with a feather. A bit of card does just as well.'],
}
/** The colour of the cloth in the pocket: the last one off the loom. */
export const dye = (cloths: string[]) => wools[cloths[cloths.length - 1] ?? '']?.tint ?? '#efe6d2'
export const weaving: Room = {
  id: 'weaving',
  things(c) {
    const w = c.t.weaving, done = w.key === c.key && !w.wool, out: Thing[] = [], u = c.held('shuttle')
    Object.keys(wools).forEach((k, i) => { if (w.wool !== k) out.push({ id: 'wool-' + k, spot: 'wool' + (i + 1), look: { shape: 'spool', tint: wools[k]!.tint }, label: done || w.wool ? null : `Thread the ${wools[k]!.name} wool`, start: 'cloth', act: () => { w.wool = k; w.rows = 0 } }) })
    const tint = wools[w.wool]?.tint
    if (tint) {
      for (let i = 0; i < w.rows; i++) out.push({ id: 'row' + i, spot: 'web', look: { shape: 'row', tint: i === ROWS - 1 ? '#efe6d2' : tint }, off: [0, 0, i * 0.055] })
      const right = w.rows % 2 === 1
      if (w.rows < ROWS) out.push({ id: 'shuttle', spot: right ? 'right' : 'left', look: { shape: 'shuttle', tint }, off: [(right ? -1 : 1) * 0.56 * u, 0, 0], label: 'Pass the shuttle', hold: 0.55, start: 'pick', done: 'latch', act: () => { w.rows++ } })
      else out.push({ id: 'cloth', spot: 'web', look: null, off: [0, 0.02, 0.16], label: 'Take the cloth off', wide: 1.5, hold: 0.9, start: 'cloth', done: 'cloth', act: () => { w.cloths.push(w.wool); w.wool = ''; w.rows = 0; w.key = c.key; c.gain('cloth_woven') } })
    }
    // a strip of every colour so far hangs by the loom
    w.cloths.slice(-12).forEach((k, i) => out.push({ id: 'sample' + i, spot: 'sample', look: { shape: 'stripe', tint: wools[k]?.tint ?? '#efe6d2' }, off: [0, -0.055 * i, 0] }))
    return out
  },
  async enter(c) {
    const w = c.t.weaving, s = c.s
    if (!s.facts.coworker || w.crane > 1 || w.key === c.key || (w.crane === 1 && !w.cloths.length)) return
    const first = w.crane === 0
    await c.guest('crane', 'worker'); await c.wait(0.5)
    const lines = first ? crane[s.facts.crane_door === 'open' ? 'open' : 'wait'] : crane.later
    for (const [i, text] of lines.entries()) await c.say(i === 1 ? 'me' : 'crane', text)
    w.crane++; c.save(); await c.guest('crane', null)
  },
}
/** What they say when you hold the cloth out to them. It is a present; they still want what they came for. */
export const thanks: Record<string, string> = {
  office: 'For me? I\'ll keep it in the good drawer. ...No. I\'ll use it. I\'ll use it on Tuesday.',
  student: 'You MADE this? With your HANDS? I\'m going to cry on it, and then I\'m going to feel terrible.',
  granny: 'Oh, that\'s uneven. That\'s lovely. You were thinking about something else just there, dear.',
  taxi: 'That\'s going on the back seat. She likes something nice under her.',
  nurse: 'It isn\'t white! Do you know how long it is since anybody gave me something that isn\'t white?',
  baker: 'I\'d put dough under that. That\'s the highest thing I can say.',
  singer: 'I\'ll wave it in the last verse, love. There\'s always one who cries.',
  inspector: 'I can\'t accept... I\'ve resigned. I can accept it. Thank you.',
  kappa: 'It will get wet. ...I will hang it on a branch. The river may look at it.',
  hitotsume: 'It\'s got a pattern! I\'m going to wrap the tofu in it. People will think it\'s a PRESENT!',
  teapot: 'A cosy? For ME? Three hundred years I\'ve been cold at the back.',
  lanternghost: 'It\'s so soft! I mustn\'t go near it. Could you put it where I can see it?',
  urashima: 'She\'s been wanting one of these. I\'ll say I had it made.',
  kitsune: 'Hand-made. One can tell. I have been given silk with less in it.',
  tanuki: 'What do you want for it? NOTHING? You can\'t want NOTHING, that\'s not how it... I\'ll carry your bags. For a year.',
  futakuchi: 'We\'ll take turns. She has it on even days. ...She says who decides what\'s even.',
  yamabiko: '...Small. ...I will hold it. ...hold it...',
  beto: 'It\'s here on the floor, isn\'t it? I can feel it. I\'ll walk round it, I don\'t want to wear it out.',
  child: 'He\'ll want to share it with the others. They\'ll take turns.',
  clerk: 'I used to buy these in, from the next town. They were never warm when you got them.',
  zashiki: 'It isn\'t a snack. I\'ll allow it.',
  noppera: '(He folds it into a flower and puts it in his buttonhole. He waves with both hands.)',
  forgotten: '...Thank you. I\'ll keep it over my arm. Then you\'ll see me coming.',
  crane: 'You did the edge yourself. ...I\'ll wear it. I won\'t take it apart to see how.',
}
