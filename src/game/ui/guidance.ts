import type { HandAction, Settings } from '../contracts'
import { jobsBefore, test, type Engine, type State, type Wait } from '../story/engine.ts'
import { items } from '../story/items.ts'

/** What was touched last. With a controller in the hands the prompts name its buttons (game/pad.ts). */
export const touched: { pad: boolean; settings?: Settings } = { pad: false }

/** The key, or the button that does the same. The letters in a ring are drawn by ui/index.ts; Ⓛ and Ⓡ are the shoulders. */
export function keyName(code: string) {
  const keys = touched.pad && touched.settings?.keys
  if (!keys) return keyLabel(code)
  if ([keys.forward, keys.back, keys.left, keys.right].includes(code)) return 'left stick'
  if ([keys.turnLeft, keys.turnRight, keys.lookUp, keys.lookDown].includes(code)) return 'right stick'
  return code === keys.use ? 'Ⓐ' : code === keys.scroll ? 'Ⓨ' : code === returnKey(keys) ? 'Ⓧ' : keyLabel(code)
}

export function keyLabel(code: string) {
  return code.replace(/^(Key|Digit)/, '').replace(/^(Control|Shift|Alt)(Left|Right)$/, '$2 $1')
    .replace(/^Arrow(.+)$/, '$1 arrow').replace(/^Numpad/, 'Num ')
}

/** The put-back key has its own row. Settings without one get the first key nothing else has. */
export const returnKey = (keys: Settings['keys']) =>
  keys.putBack ?? ['KeyR', 'KeyF', 'KeyQ', 'KeyG', 'KeyB', 'KeyX', 'KeyV'].find(k => !Object.values(keys).includes(k))!

/** `esc`: what Esc does here; left out for who knows it. */
export function handTip(t: string | null, settings: Settings, esc = 'Esc to stop') {
  if (!t) return null
  const key = keyName(settings.keys.use)
  if (touched.pad) {
    const hint = t.replace('Scroll to choose.', 'Left stick to choose  ·')
      .replace(/^.+ turn it  ·/, 'Left stick to turn it  ·').replace('← → another', 'Ⓛ Ⓡ another')
      .replace(/\b(Press|Hold|Release)\b/g, verb => verb + ' ' + key)
      .replace(/^Move to turn/, 'Left stick to turn')
      .replace(/^(Brush the paper|Wipe the mist|Mop the floor|Circle the ladle)/, settings.singlePress ? '$1' : 'Left stick · $1')
    return esc ? hint + '   ·   ' + esc : hint
  }
  const hint = t.replace('Scroll to choose.', 'Wheel or ← → ·')
    .replace(/\b(Press|Hold|Release)\b/g, verb => verb + ' ' + key + ' or click')
    .replace(/^Move to turn/, 'Move the mouse to turn')
    .replace(/^(Brush the paper|Wipe the mist|Mop the floor|Circle the ladle)/,
      settings.singlePress ? '$1' : 'Move the mouse · $1')
  return esc ? hint + '   ·   ' + esc : hint
}

type Candidate = { id: string; distance: number; reach: number; angle: number; wide?: number; blocked?: boolean; /** Half its width, as an angle. */ size?: number }

/** Angles in radians. A tie goes to the nearer object. Keep the last target within 1.4 degrees. */
export function chooseFocus<T extends Candidate>(targets: T[], previous?: string): T | null {
  // the miss is counted from the edge of a thing, so a big one does not lose to a small neighbour for being big;
  // with the dot on both, the one the dot is nearer the middle of wins, for its size
  let best: T | null = null, score = Infinity, deep = Infinity
  for (const t of targets) {
    if (t.blocked || t.distance > t.reach) continue
    const limit = 0.2 * (t.wide ?? 1) * Math.min(1.6, 1.4 / Math.max(0.5, t.distance))
    const bias = t.id === previous ? 0.025 : 0, size = t.size ?? 0
    if (t.angle > Math.max(limit, size) + bias) continue
    const miss = Math.max(0, t.angle - size) - bias, inside = size ? t.angle / size : t.angle
    if (miss < score || (miss === score && best && (inside < deep || (inside === deep && (t.distance < best.distance ||
      (t.distance === best.distance && t.id < best.id)))))) {
      best = t
      score = miss
      deep = inside
    }
  }
  return best
}

const memories: Record<string, string> = {
  hook: 'What did you leave hanging up?', mirror: 'How do you look tonight?',
  desk: 'Where did the last clerk do the writing?', window: 'What can you hear through the glass?',
  sign: 'How will anyone know the shop is open?', backsoon: 'What will the next customer see while you’re out?',
  board: 'Where do they put news for passengers?', broth: 'What did the leaf ask for?',
  fax: 'What has just come out of the fax?', ivy: 'How many stone heads can you see?',
  locker: 'Which door didn’t quite shut?', photos: 'Whose names did they keep on the wall?',
  seat: 'Where do the customers rest their feet?', shelf: 'Which packets look wrong?',
  shrine: 'Did you see the scrap of paper?', stairs: 'Where did the noise come from?',
  stockroom: 'Who turned the packets round?', stool: 'Where is everyone looking?',
  stump: 'Where could you sit for a while?', till: 'Have you counted tonight’s money?',
  light: 'What did the wind get at?', clock: 'What do you hear over the door on other nights?',
  train: 'What just pulled in?', water: 'What can you see over the rail?',
}

const jobs: Record<HandAction, [string, string]> = {
  oden: ['Which corner of the pot has what they asked for?', 'Turn the wheel to choose. Dip the ladle before lifting it.'],
  rice: ['What goes in the middle?', 'Turn the wheel to choose the filling. Watch the pulse.'],
  micro: ['The lid’s still cold.', 'The dial starts the oven. Wait for the bell.'],
  tea: ['There’s a line inside the cup.', 'Stop pouring at the gold line.'],
  coffee: ['How full is the cup?', 'Stop pouring at the gold line.'],
  paint: ['Where is the paper still blank?', 'Brush across the empty parts of the page.'],
  floor: ['Wet shoes leave tracks.', 'Pass the mop over the footprints.'],
  broth: ['The foam is on top.', 'Move the ladle in circles.'],
  kettle: ['Is there enough water for tea?', 'Fill the kettle before opening.'],
  lanterns: ['How long are the wicks?', 'Trim each of the three wicks.'],
  windows: ['Which side has the mist on it?', 'Wipe the inside of the glass.'],
  sweep_snow: ['The snow is soft, and it’s only just come down.', 'Push it off the step with the broom.'],
  pour_flask: ['Three ladles fill it.', 'Dip, pour, and turn the cap on.'],
  turn_packets: ['They’ve all got their backs to you.', 'Sweep your hand along the packets to turn them round.'],
  tap_dent: ['It only wants a soft hammer.', 'Tap all round the dent until it’s gone.'],
  hold_post: ['It only has to stay upright.', 'Both hands round the post. The tanuki does the hitting.'],
  draw_stool: ['There’s dust on the seat.', 'Wipe it, then draw the stool out a little.'],
}

export function clues(e: Engine, job?: HandAction, single = false) {
  if (job) return [jobs[job][0], single ? 'One press starts the job. Your hands will finish it.' : jobs[job][1]]
  const { wait: w, s } = e
  switch (w.k) {
    case 'want': return w.hints
    case 'talk': {
      const spot = s.people.find(p => p.who === w.who)?.spot ?? ''
      const where: Record<string, string> = { hut: 'by the hut', stockroom: 'in the stockroom', workroom: 'by the stairs',
        seat: 'by the window', bench: 'by the bench', stool: 'by the stool', stand: 'by the umbrellas', far: 'by the door' }
      return ['Who hasn’t had a chance to speak?', w.who === 'beto' ? 'Try saying hello to the footsteps.' :
        'Say hello ' + (s.place === 'street' ? 'at the stall' : where[spot] ?? (s.place === 'shop' ? 'at the counter' : 'on the path')) + '.']
    }
    case 'go': {
      const recall: Record<string, string> = { shop: s.facts.clock_stopped ? 'What’s missing from under the floor?' : s.place === 'room' ? 'Something is humming under the floor.' : 'Which way did you come?',
        room: 'Where did you leave the brush?', hill: 'Where can you see over the rooftops?',
        bridge: 'Where does the road cross the water?', stop: 'Which end of the street has rails?', street: 'What’s outside the shop?' }
      return [recall[w.place] ?? 'Which way did you come?', w.text]
    }
    case 'use':
      if (w.spot === 'window' && s.place === 'shop') return ['Where are the drums coming from?', 'The window seat is beside the front door.']
      if (w.spot === 'desk' && /paint/i.test(w.text)) return ['What’s missing from tonight’s page?', 'The brush is on the desk under the window.']
      if (w.spot === 'desk' && s.place === 'shop') return ['What’s lying on the counter?', w.goal]
      if (s.place === 'street' && s.fx === 'fog') return [w.spot === 'door' ? 'What’s standing in the road?' : 'Where is the sound coming from?', w.goal]
      return [memories[w.spot] ?? 'What did you see just now?', ...(w.hints.length ? w.hints : [w.text])]
    case 'statues': return s.statues.filter(Boolean).length >= 5
      ? ['How many hats did the child count?', 'You can leave the last head bare and go home along the path.']
      : ['What did the wind take?', 'The hats fit the bare heads by the water.']
    case 'prep': return ['What’s the paper beside the steamed buns?', jobsBefore(s.night) === 1 ? 'Read the list by the steamed buns, and choose one job.' : 'Read the list by the steamed buns, and choose three jobs.']
    default: return []
  }
}

/** Resolve against the live set. The shop and the festival sell different things. */
export function hintTarget(e: Engine, available: string[], job?: HandAction): string | undefined {
  const { wait: w, s, beat } = e
  if (job) return 'hands'
  if (w.k === 'use') return 'spot:' + w.spot
  if (w.k === 'prep') return 'spot:slip'
  if (w.k === 'talk') return 'person:' + w.who
  if (w.k === 'go') return available.find(id => id.startsWith('exit:'))
  if (w.k === 'statues') return s.statues.filter(Boolean).length >= 5 ? 'leave' : 'statue' + s.statues.indexOf(null)
  if (w.k !== 'want' || beat?.t !== 'want') return
  const accepts = beat.takes.filter(t => !t.stay && test(s, t.cond)).flatMap(t => t.items)
  const fits = (id: string) => accepts.some(x => x === id || (x.endsWith('*') && id.startsWith(x.slice(0, -1))) ||
    (id === 'herb_tea' && x === 'tea_cup'))
  const held = !s.bare && s.bag[s.held] && fits(s.bag[s.held]) ? s.bag[s.held] : s.bag.find(fits)
  if (held) return !s.bare && s.bag[s.held] === held
    ? w.who === 'forgotten' && !s.people.some(p => p.who === w.who) ? 'spot:stool' : 'person:' + w.who
    : 'pocket:' + held
  for (const id of Object.keys(items).filter(fits)) {
    const source = items[id]!.from
    const hot = available.includes('take:' + id) ? 'take:' + id : id === 'tea_cup' ? 'tea' :
      id === 'bento_hot' && !s.bag.includes('bento') ? 'take:bento' : source
    if (hot && available.includes(hot)) return hot
  }
}

/** Something to read first. Whoever is stopped at a door for it reads it there. */
export const reading = (w: Wait) => w.k === 'use' && (w.spot === 'desk' || w.spot === 'fax') && /^(Read|Look at) /.test(w.text)

/** What there is to do first, as the clerk would think it. */
export const firstly = (text: string) => `I want to ${text[0]!.toLowerCase()}${text.slice(1).replace(/[.!]$/, '').replace(/\byour\b/, 'my')} first`

export function closedExit(s: State, w: Wait, id: string) {
  const help = s.help, key = s.place + '.' + id
  if (!help || help.exits.includes(key)) return
  help.exits.push(key) // trying a door is not being lost: it brings no hint nearer
  return whyShut(s, w)
}
/** Why this way is shut just now: the same answer every time. */
export function whyShut(s: State, w: Wait) {
  if (w.k === 'want' || w.k === 'talk') return 'I’ve still got a customer.'
  if (w.k === 'statues') return 'There are hats left in the bundle.'
  if (w.k === 'use' && w.spot === 'window' && s.place === 'shop') return 'The drums are right outside the window.'
  if (w.k === 'use' && w.spot === 'till') return 'I haven’t counted the money yet.'
  if (w.k === 'use' && w.spot === 'backsoon') return 'From the street, the sign still says we’re open.'
  if (w.k === 'use' && w.spot === 'sign') return 'I haven’t opened up yet.'
  if (s.phase === 'dawn') return 'I’ll finish the page upstairs.'
  if (reading(w)) return w.k === 'use' && w.spot === 'fax' ? 'I haven’t read the fax yet.' : 'I haven’t read tonight’s page yet.'
  if (w.k === 'use' && w.text) return `${firstly(w.text)}.`
  if (w.k === 'prep') return 'I haven’t read the list by the steamed buns yet.'
  return w.k === 'go' ? 'That’s the wrong way.' : 'I’m not finished here yet.'
}

export function reminder() {
  let step: State['help'], elapsed = 0, closed = 0, pointed: State | undefined
  return (e: Engine, dt: number, paused: boolean, scroll: string) => {
    const h = e.s.help
    // the first night: the jobs are done and the sign has not been turned
    if (e.s.night !== 1 || e.wait.k !== 'use' || e.wait.spot !== 'sign') closed = 0
    else if (!paused && pointed !== e.s && (closed += dt) >= 12) {
      pointed = e.s
      return 'The sign on the door still says CLOSED.'
    }
    if (paused || !h || h.shown || h.clues || !['use', 'want', 'talk', 'go', 'statues', 'prep'].includes(e.wait.k)) return
    if (step !== h) { step = h; elapsed = 0 }
    elapsed += dt
    if (elapsed < 60 && h.failures < 3) return // whoever presses at nothing three times is lost
    h.shown = true
    return keyName(scroll) + ' · There’s a note in the margin'
  }
}
