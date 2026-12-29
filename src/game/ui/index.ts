import type { Ui, UiHost, Settings } from '../contracts'
import { countInBag, jobsBefore, pocketStart, POCKETS, type State, type Engine } from '../story/engine'
import type { HandAction } from '../contracts'
import { saves } from '../save'
import { local } from '../local'
import type { TipMore } from '../hands'
import { clues, handTip, keyLabel, keyName, returnKey, touched } from './guidance'
import { defaultSettings } from './defaults'
import type { Moment } from '../story/parse'
import { items, wares, placement, roomNames, prepJobs, jobTonight, forStreet, STREET_FROM } from '../story/items'
import './paper.css'
import { sketch } from './sketch'
import { roll } from './credits'
import { moment } from './moments'
import { moreMark } from './more'
import { fitOrder, sentences } from './pin'
export { defaultSettings } from './defaults'
export { steer } from './focus'

const names: Record<string, string> = {
  _: '',
  me: 'You',
  office: 'The office worker',
  student: 'The student',
  granny: 'The old woman',
  nurse: 'The nurse',
  baker: 'The baker',
  taxi: 'The taxi driver',
  singer: 'The singer',
  inspector: 'The inspector',
  beto: 'Betobeto-san',
  child: 'The child in yellow',
  clerk: 'Haru',
  crane: 'The coworker',
  forgotten: 'The traveller',
  futakuchi: 'The lady with the long hair',
  hitotsume: 'The one-eyed boy',
  kappa: 'Kappa',
  kasa: 'The umbrella',
  kitsune: 'The fox lady',
  lanternghost: 'The lantern',
  noppera: 'The faceless gentleman',
  tanuki: 'Tanuki',
  teapot: 'The teapot',
  urashima: 'The fisherman',
  yamabiko: 'Yamabiko',
  zashiki: 'The child in the stockroom',
}
const clock: Record<string, string> = {
  dusk: '18:00',
  evening: '21:00',
  two: '02:00',
  break: '04:00',
  dawn: '05:30',
}
/** The handwriting's 1 looks like a 7, so nights are written out. */
const inWords = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen']
const endingName = (s: State) => s.facts.ending === 'keep' ? 'The morning shift' :
  s.facts.ending === 'travel' ? 'Until spring' : 'The next clerk'
const SIZES: Settings['textSize'][] = [1, 1.25, 1.5, 1.75, 2]
/** What the fax in your hand says: it is printed in Japanese only. */
const readings: Record<string, string> = {
  fax: 'Yonaka Mart head office, to Branch 0: “A notice from head office. Please check.”',
}
type GameUi = Ui & {
  /** The names at the end of the last night, two at a time: who, and what became of them. False when somebody went past them with Esc. */
  credits(list: { who: string; text: string }[], live: () => boolean, shown: (who: string[]) => void): Promise<boolean>
  /** One slip like those: a line, or the name of the shop. */
  credit(slip: { text?: string; name?: string; shop?: boolean }, live: () => boolean): Promise<boolean>
  /** `turn`: the yaw still to go to face the sound, in radians, left positive. */
  caption(text: string, turn?: number): void
  openBook(old: State | null): Promise<State | null>
  guide(e: Engine, job?: HandAction): Promise<boolean>
  mark(x: number, y: number): void
  /** A few words beside somebody, for a moment: across and down, in percent. */
  beside(text: string, x: number, y: number): void
  /** An arrow at the edge that says which way to turn: yaw and pitch still to go, in radians (left and up are positive). */
  point(where: () => { yaw: number; pitch: number }): void
  /** The player looks at the guest whose order is open: the note shows the whole of it. */
  face(on: boolean, /** Where their face is in the window, left and right edge, 0 to 1: the note keeps clear of it. */ from?: number, to?: number): void
  handTip(text: string | null, more?: TipMore): void
  /** The pockets come up for a few seconds. */
  pockets(): void
  /** The money stays for as long as one looks at the till. */
  purse(on: boolean): void
  /** The note with the open order gives way: what one looks at lies behind it. */
  shy(on: boolean): void
  /** Where that note lies, in parts of the window, 0 to 1: left, top, right, bottom. Nothing when there is none. */
  notePlace(): readonly [number, number, number, number] | null
  /** You sit at the window and do nothing: everything on the screen goes. */
  resting(on: boolean): void
  /** The three jobs before opening, on a slip at the edge of the picture. */
  slip(ids: string[]): Slip
  prompt(text: string | null, low: boolean, below: number, thought: boolean): void
  /** `picture`: the page that was painted just now. */
  nightEnd(s: State, title: string, buy?: (id: string) => boolean, picture?: HTMLCanvasElement | null): Promise<void>
  /** `soft`: it gets dark all over at once, as when eyes close. */
  wipe(cover: boolean, soft?: boolean): Promise<void>
}
export type Slip = {
  /** This job is being done. `byHand`: leaving it hands it over. */
  at(i: number, byHand: boolean): void
  /** A line goes through it, and what it brings stands beside it. */
  done(i: number): void
  /** All three are through: it stays a few seconds, or until the player does something. */
  end(): void
}
function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', cls = '') {
  const e = document.createElement(tag)
  e.className = cls
  e.textContent = text
  parent.append(e)
  return e
}
/** Is there something on head office's list that could not be paid for yesterday? */
function withinReach(s: State) {
  const before = s.yen - ((s.stats.earned ?? 0) - (s.stats['earned.' + s.night] ?? 0))
  return Object.entries(wares).some(([id, w]) => !s.owned.includes(id) && w.price <= s.yen &&
    (forStreet(id) ? s.night === STREET_FROM || (s.night > STREET_FROM && w.price > before) : w.price > before))
}
/** The clerk about a thing on the list, before anything of it stands in the shop. */
const roomFor: Record<string, string> = {
  radio: 'a radio', plant: 'a money tree', curtain: 'a curtain', lamp: 'a paper lamp', fishbowl: 'a goldfish', clock: 'a clock', rug: 'a rug', steamer: 'a bun steamer',
  grinder: 'a coffee grinder', kotatsu: 'a kotatsu', jukebox: 'a jukebox', aquarium: 'an aquarium', cathouse: 'a house for the cats', plum: 'a plum tree', parasol: 'a bench outside', streetlights: 'lanterns outside',
}
/** One or two things that could be had this morning, on the first two mornings there are any. Whoever has bought something knows the list. */
function firstLook(s: State) {
  const key = 'list.' + s.night, seen = Object.keys(s.stats).filter((k) => k.startsWith('list.') && k !== key)
  if (s.owned.length || seen.length > 1) return []
  const all = Object.entries(wares).filter(([id, w]) => w.price <= s.yen && (!forStreet(id) || s.night >= STREET_FROM)).sort((a, b) => a[1].price - b[1].price).map(([id]) => id)
  if (all.length) s.stats[key] = 1
  // the second morning begins with another one, if there is another
  return (seen.length && all.length > 1 ? all.slice(1) : all).slice(0, 2)
}
/** What can be bought for the shop, with the money there is. */
function orders(p: HTMLElement, s: State, buy: (id: string) => boolean, till = p) {
  const balance = add(till, 'strong'),
    list = add(p, 'div', '', 'orders'),
    late = s.night >= STREET_FROM
  if (late) add(p, 'h2', 'For the street')
  const outside = late ? add(p, 'div', '', 'orders') : null
  const update = Object.entries(wares).filter(([id]) => late || !forStreet(id)).map(([id, w]) => {
    const b = button(forStreet(id) ? outside! : list, '', () => {
      if (s.yen >= w.price && !s.owned.includes(id) && buy(id)) {
        refresh()
      }
    })
    b.append(sketch(id))
    add(b, 'span', w.name)
    const price = add(b, 'strong')
    add(b, 'small', placement[id], 'location')
    add(b, 'small', w.text)
    return () => {
      const owned = s.owned.includes(id)
      price.textContent = owned
        ? 'Owned'
        : '¥' + w.price.toLocaleString('en-US')
      price.className = owned ? 'stamp' : ''
      b.setAttribute('aria-disabled', String(owned || s.yen < w.price))
    }
  })
  function refresh() {
    balance.textContent = 'In the till   ¥' + s.yen
    update.forEach((f) => f())
  }
  refresh()
}
/** Text with the buttons of a controller drawn in it. */
function write(e: HTMLElement, t: string) {
  e.textContent = ''
  if (touched.pad) t = t.replace('Esc to', 'Ⓑ to')
  for (const x of t.split(/([ⒶⒷⓍⓎⓁⓇ])/)) {
    const name = { 'Ⓐ': 'A', 'Ⓑ': 'B', 'Ⓧ': 'X', 'Ⓨ': 'Y', 'Ⓛ': 'LB', 'Ⓡ': 'RB' }[x]
    if (name) add(e, 'kbd', name, name.length > 1 ? 'shoulder' : '')
    else e.append(x)
  }
}
function button(parent: HTMLElement, label: string, action: () => void) {
  const b = add(parent, 'button', label)
  b.type = 'button'
  b.onclick = action
  // one highlighted row, never two; and only when the mouse really moves, not when a page opens under it
  b.onmousemove = (e) => {
    if ((e.movementX || e.movementY) && !b.disabled && document.activeElement !== b) b.focus({ preventScroll: true })
  }
  return b
}
function roomList(s: State, night?: number) {
  return (
    s.rooms
      .filter((r) => !night || (s.stats['room.' + r] ?? s.night) <= night)
      .map((r) => roomNames[r])
      .join(', ') || 'None yet'
  )
}
export function createUi(host: UiHost & { /** Milliseconds a page that opened by itself does not listen. */ settle?: number; /** Nobody chose their settings here yet. */ first?: () => boolean }): GameUi {
  let settings = structuredClone(host.settings)
  const root = add(document.body, 'div', '', 'ym')
  function scale() {
    root.style.fontSize = 18 * settings.textSize + 'px'
    root.toggleAttribute('data-large', settings.textSize > 1.4)
    root.toggleAttribute('data-huge', settings.textSize > 1.6)
    root.toggleAttribute('data-easy', settings.textSize >= 1.25) // the order that stays is read as easily as speech
    root.classList.toggle('bigdot', settings.dot === 'large')
    root.classList.toggle('plain', settings.plainHeadings)
    root.classList.toggle('keep', settings.keepPockets)
    // brightness is one multiplier over the finished picture; the pages and the colours it is painted with stay
    const picture = document.querySelector<HTMLCanvasElement>('body > canvas')
    if (picture) picture.style.filter = settings.brightness === 1 ? '' : `brightness(${settings.brightness})`
  }
  scale()
  const hud = add(root, 'div', '', 'hud'),
    left = add(hud, 'div', '', 'left'),
    time = add(left, 'div', '', 'paper'),
    yen = add(hud, 'div', '', 'yen paper'),
    bag = add(hud, 'div', '', 'bag'),
    prompt = add(hud, 'div', '', 'prompt paper'),
    tip = add(hud, 'div', '', 'tip paper'),
    unseen = add(hud, 'div', '', 'unseen'),
    note = add(hud, 'div', '', 'pinned paper'),
    reading = add(hud, 'div', '', 'reading paper')
  unseen.setAttribute('role', 'status')
  unseen.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'
  // the key of the scroll brings the whole line back to who has forgotten; once more, and the scroll opens
  let working: ({ t: string } & TipMore) | null = null, recalled = false
  addEventListener('keydown', (e) => {
    if (!working?.t || recalled || !(working.tried! >= 1) || !shade.hidden || e.code !== settings.keys.scroll || e.repeat) return
    e.preventDefault()
    e.stopImmediatePropagation()
    recalled = true
    api.handTip(working.t, working)
  }, { capture: true })
  // the key lesson stands on top of the pockets, however high they are
  const sizes = new Map<HTMLElement, [number, number]>(), sized = new ResizeObserver(() => {
    root.style.setProperty('--bag', bag.offsetHeight + 'px')
    for (const e of [bag, tip, prompt, reading, note]) sizes.set(e, [e.offsetWidth, e.offsetHeight])
    place = undefined
  })
  for (const e of [bag, tip, prompt, reading, note]) sized.observe(e)
  /** The lowest the prompt may begin, in pixels: over the pockets and over the lesson, where it would lie across them. */
  function floor() {
    const [w, h] = sizes.get(prompt) ?? [0, 0], left = (innerWidth - w) / 2 - 6, right = innerWidth - left, low = innerHeight * 0.98, [bw, bh] = sizes.get(bag) ?? [0, 0], [tw, th] = sizes.get(tip) ?? [0, 0], [rw, rh] = sizes.get(reading) ?? [0, 0], em = parseFloat(root.style.fontSize)
    let top = innerHeight * 0.98 - h
    if (bh && innerWidth * 0.98 - bw < right) top = Math.min(top, low - bh - h - 8)
    if (th && !working && innerWidth * 0.016 + tw > left) top = Math.min(top, low - bh - em * 0.5 - th - h - 8)
    if (rh && innerWidth * 0.98 - rw < right) top = Math.min(top, low - bh - em * 0.5 - rh - h - 8)
    return top
  }
  const alerts = add(root, 'div', '', 'alerts'),
    caption = add(root, 'div', '', 'caption paper'),
    speech = add(root, 'div', '', 'speech paper'),
    shade = add(root, 'div', '', 'shade'),
    wipe = add(root, 'div', '', 'wipe')
  hud.hidden = shade.hidden = speech.hidden = wipe.hidden = true
  let active: State | undefined,
    fade = 0,
    captionTimer = 0,
    timeTimer = 0,
    tipTimer = 0,
    facing: [number, number] | null = null,
    ordered = '',
    bagKey = '',
    inRow: number[] | undefined,
    canReturn = false,
    slip: { sheet: HTMLElement; off: AbortController; timer: number } | undefined,
    handing = false
  function dropSlip() {
    handing = false
    if (!slip) return
    clearTimeout(slip.timer)
    slip.off.abort()
    slip.sheet.remove()
    slip = undefined
  }
  // what the scroll can read back to you: the request that is still open, the last few things said, and the hints you asked for
  type Line = { who: string; text: string; sketch?: Moment; /** The same wish, readable without the line before it. */ alone?: string }
  let asked: Line | undefined,
    heard: Line[] = [],
    hinted = { key: '', n: 0 }
  let showTarget: (() => void) | undefined, jobHint: HandAction | undefined
  let revisit: (() => void) | undefined
  const plain = (text: string) => text.replace(/^\((.*)\)$/, '$1')
  /** The open order as a small note. Its size goes by its text alone, so it is the same until it is served. */
  function pin() {
    note.replaceChildren()
    place = undefined
    if (!asked) return
    if (names[asked.who]) add(note, 'strong', called(asked.who))
    note.classList.toggle('drawn', !!asked.sketch)
    if (asked.sketch) note.prepend(moment(asked.sketch))
    const all = asked.alone ?? asked.text, span = add(note, 'span', all)
    if (!span.offsetHeight) return // out of sight there is nothing to measure: visible() pins it again
    const fits = () => span.offsetHeight < parseFloat(getComputedStyle(span).lineHeight) * 3.5
    // a long order gets a wider note, then smaller letters; only then are words left out
    for (const shape of ['', 'wide', 'wider', 'wider small']) {
      note.classList.remove('wide', 'wider', 'small')
      if (shape) note.classList.add(...shape.split(' '))
      if (fits()) return
    }
    span.textContent = fitOrder(all, (t) => { span.textContent = t; return fits() })
  }
  void document.fonts.ready.then(pin)
  /** Does the note lie over the face of who is asking? `right`: if it lay on that side. */
  function overFace(right: boolean) {
    const wide = (sizes.get(note)?.[0] ?? 0) / innerWidth
    return !!facing && (right ? facing[1] > 0.98 - wide : facing[0] < 0.02 + wide)
  }
  /** The note never fades and never shrinks: it goes to the other side, and stays there. */
  function swap() {
    const right = note.classList.contains('right')
    if (overFace(!right)) return
    note.classList.toggle('right', !right)
    place = undefined
  }
  function wake() {
    hud.classList.remove('idle')
    clearTimeout(fade)
    fade = window.setTimeout(() => hud.classList.add('idle'), 4800)
  }
  // the pockets and the money are there for a few seconds, counted while they can be seen, and then the picture is the shop's again
  const staying = new Map<HTMLElement, number>()
  let counting = 0
  function linger(e: HTMLElement, ms = 4000) {
    staying.set(e, ms)
    e.classList.add('out')
    counting ||= window.setInterval(() => {
      if (hud.hidden || !speech.hidden || !shade.hidden || working) return
      for (const [x, left] of staying) {
        if (left > 200) staying.set(x, left - 200)
        else {
          staying.delete(x)
          x.classList.remove('out')
        }
      }
      if (!staying.size) counting = (clearInterval(counting), 0)
    }, 200)
  }
  /** What was in the till when it was last written down. */
  let till: number | undefined, place: readonly [number, number, number, number] | null | undefined
  const written = new WeakMap<HTMLElement, string>()
  function set(e: HTMLElement, t: string) {
    if ((written.get(e) ?? '') !== t) {
      written.set(e, t)
      write(e, t)
      wake()
    }
  }
  // another thing was touched than before (pad.ts): the prompt is written every picture, the rest here
  addEventListener('ym:touched', () => {
    root.classList.toggle('pad', touched.pad)
    if (working) api.handTip(working.t, working)
    else set(tip, '')
    bagKey = ''
    if (active) api.hud(active, inRow, canReturn)
  })
  /** Nobody has a name tag before you have met them properly. */
  const called = (who: string) => {
    const f = active?.facts ?? {}
    if (active && who === 'crane' && active.night < 7 && !f.coworker) return 'The woman at the door'
    if (active && who === 'clerk' && !f.haru) return 'The new face'
    if (active && who === 'beto' && !f.beto) return 'Footsteps'
    return names[who] ?? ''
  }
  let line: AbortController | undefined, page: AbortController | undefined
  /** Cuts the line being said again, after the window or the letters changed. */
  let refit: (() => void) | undefined
  addEventListener('resize', () => { refit?.(); pin() })
  // the pause page lies on top of whatever was open; what opens by itself meanwhile waits for it to close
  let paused = false,
    waiting: (() => void)[] = []
  // the key that carried you through the last lines, and until when a page does not listen to it
  let carried = { code: '', at: -1e9 },
    deaf = 0
  function closeLine() {
    line?.abort()
    line = undefined
    speech.hidden = true
    speech.replaceChildren()
    refit = undefined
  }
  /** Would the box as it stands go over its 45 in 100 of the height? */
  function tooTall() {
    speech.style.maxHeight = 'none'
    const tall = speech.offsetHeight > innerHeight * 0.45
    speech.style.maxHeight = ''
    return tall
  }
  /** How high the words stand, in pixels: as many rows as 140 letters take in this window at this size, two at least. The same for every line, so the box keeps its size. */
  function rows(words: HTMLElement) {
    const css = getComputedStyle(words), line = parseFloat(css.lineHeight), em = parseFloat(css.fontSize)
    return line * Math.max(2, Math.min(Math.ceil((62 * em) / (words.clientWidth || 1)), Math.floor((innerHeight * 0.25) / line)))
  }
  /** A long line is said in several boxes. */
  function split(words: HTMLElement, text: string) {
    words.style.minHeight = ''
    const most = rows(words) + 2, fits = (t: string) => { words.textContent = t; return words.offsetHeight <= most && !tooTall() }
    if (fits(text)) return [text]
    const units = sentences(text).flatMap((x) => fits(x) ? [x] : x.split(' '))
    const out: string[] = []
    let box = ''
    for (const unit of units) {
      const both = box ? box + ' ' + unit : unit
      if (!box || fits(both)) box = both
      else { out.push(box); box = unit }
    }
    return [...out, box]
  }
  function talk(who: string, text: string, opts: { i: number; text: string }[]): Promise<number> {
    closeLine()
    if (active && who !== '_' && who !== 'me') active.stats['met.' + active.night + '.' + who] = 1
    heard = [...heard, { who, text }].slice(-5)
    line = new AbortController()
    const signal = line.signal
    speech.hidden = false
    if (names[who]) add(speech, 'strong', called(who), 'strip')
    const words = add(speech, 'p', '', who === '_' ? 'narration' : '')
    const list = add(speech, 'div', '', 'choices')
    const more = moreMark(speech, list) // answers too long even for a box of their own scroll, and say so
    const next = add(speech, 'span', '▼', 'next')
    let parts: string[] = [], at = 0, chars: string[] = [], pos = 0,
      selected = 0, timer = 0, born = performance.now()
    let choices: HTMLButtonElement[] = []
    const speed = opts.length || settings.textSpeed === 'instant' ? 0 : settings.textSpeed === 'slow' ? 56 : 26
    const last = () => at >= parts.length - 1
    signal.onabort = () => clearInterval(timer)
    function finish() {
      clearInterval(timer)
      words.textContent = parts[at]!
      pos = chars.length
    }
    return new Promise((resolve) => {
      /** A press meant for the line before must not pick an answer that has only just come up. */
      const early = () => choices.length > 0 && performance.now() - born < 500
      function accept(index = selected) {
        if (pos < chars.length) return finish()
        if (!last()) return draw(at + 1, true)
        closeLine()
        resolve(opts[index]?.i ?? 0)
      }
      const answers = () => opts.map((o, i) => button(list, i + 1 + '.  ' + o.text, () => accept(i)))
      /** Box number `n`; the answers stand under the last one. */
      function draw(n: number, typed: boolean) {
        clearInterval(timer)
        at = n
        chars = Array.from(parts[at]!)
        list.replaceChildren()
        choices = last() ? answers() : []
        next.hidden = !!choices.length
        words.textContent = parts[at]!
        words.hidden = !parts[at]
        words.style.minHeight = choices.length ? '' : rows(words) + 'px' // one size from line to line; only answers make the box grow
        born = performance.now()
        pos = 0
        if (typed && speed && chars.length) {
          if (choices.length) words.style.minHeight = words.offsetHeight + 'px' // the box has its full height at once and does not grow while the words come
          words.textContent = ''
          timer = window.setInterval(() => {
            words.textContent += chars[pos++] ?? ''
            if (pos >= chars.length) finish()
          }, speed)
        } else finish()
        if (choices.length) move(0)
        more()
      }
      /** Cuts the line to the window and the letters as they are now. */
      function lay(typed: boolean) {
        const read = parts.slice(0, at).join(' ').length
        words.hidden = false
        list.replaceChildren()
        next.hidden = false
        parts = split(words, text)
        // the answers may want a box to themselves
        const tail = parts.at(-1)!
        choices = answers()
        next.hidden = !!choices.length
        words.textContent = tail
        if (choices.length && tooTall()) {
          words.textContent = ''
          list.replaceChildren()
          next.hidden = false
          parts = [...split(words, text), '']
        }
        let n = 0
        for (let seen = 0; n < parts.length - 1 && seen + parts[n]!.length < read; n++) seen += parts[n]!.length + 1
        draw(n, typed)
      }
      refit = () => lay(false)
      function move(step: number) {
        if (choices.length) {
          selected = (selected + step + choices.length) % choices.length
          choices[selected]?.focus({ preventScroll: true })
          choices[selected]?.scrollIntoView({ block: 'start' }) // the one picked is whole, also where they do not all fit
        }
      }
      lay(true)
      window.addEventListener(
        'keydown',
        (e) => {
          if (page || e.code === 'Escape') return // Escape always opens the pause page
          // whoever has read the order may simply walk off: the box becomes a note and the step is taken
          const k = settings.keys
          if (!opts.length && pos >= chars.length && !e.repeat && asked?.text === plain(text) &&
            [k.forward, k.back, k.left, k.right, k.turnLeft, k.turnRight, 'ArrowUp', 'ArrowDown'].includes(e.code)) { at = parts.length - 1; return accept() }
          e.preventDefault()
          e.stopImmediatePropagation()
          if (e.repeat) return
          const n = Number(e.key) - 1
          if (choices[n]) accept(n)
          else if (e.code === settings.keys.use || ['Enter', 'Space'].includes(e.code)) {
            if (early() || (choices.length && carried.code === e.code && performance.now() - carried.at < 300)) return
            carried = { code: e.code, at: performance.now() }
            accept()
          }
          else if (['Tab', 'ArrowDown', 'ArrowRight'].includes(e.code)) move(e.shiftKey ? -1 : 1)
          else if (['ArrowUp', 'ArrowLeft'].includes(e.code)) move(-1)
        },
        { capture: true, signal },
      )
      window.addEventListener(
        'wheel',
        (e) => {
          if (!page) {
            e.preventDefault()
            e.stopImmediatePropagation()
            move(Math.sign(e.deltaY))
          }
        },
        { capture: true, passive: false, signal },
      )
      window.addEventListener(
        'mousedown',
        (e) => {
          if (page) return
          e.preventDefault()
          e.stopImmediatePropagation()
          if (e.button !== 0 || e.detail > 1 || early()) return
          const i = choices.findIndex((b) => e.target instanceof Node && b.contains(e.target))
          accept(document.pointerLockElement || i < 0 ? selected : i)
        },
        { capture: true, signal },
      )
    })
  }
  /** A page: a middle that scrolls, and under it a bar with the way out, which takes its own height. */
  function show<T>(
    title: string,
    build: (body: HTMLElement, done: (value: T) => void, foot: HTMLElement, head: HTMLElement) => void,
    escape?: T,
    style = '',
    byItself = false,
  ): Promise<T> {
    const pause = style === 'menu pause'
    if (paused && !pause) return new Promise<T>((resolve) => waiting.push(() => void show(title, build, escape, style, true).then(resolve)))
    // the page the pause covers keeps everything on it; only its ears are shut
    const under = pause && page ? { page, sheet: shade.lastElementChild as HTMLElement, at: document.activeElement as HTMLElement | null } : undefined
    page?.abort()
    let ac = new AbortController()
    page = ac
    shade.hidden = false
    if (under) under.sheet.hidden = true
    else shade.replaceChildren()
    if (pause) paused = true
    const sheet = add(shade, 'section', '', 'paper ' + style)
    sheet.tabIndex = -1
    sheet.setAttribute('role', 'dialog')
    sheet.setAttribute('aria-label', title)
    const ready = byItself ? performance.now() + (host.settle ?? 0) : 0
    let head = sheet, body = sheet, foot = sheet
    let back: (() => void) | undefined, bind: ((code: string) => void) | undefined
    const steps = new WeakMap<Element, (by: number) => void>()
    return new Promise<T>((resolve) => {
      let over = false
      function done(value: T) {
        if (over) return
        over = true
        deaf = 0
        page?.abort()
        sheet.remove()
        const leaving = pause && value === 'title'
        if (under && !leaving) {
          under.sheet.hidden = false
          under.sheet.dispatchEvent(new Event('ym:uncovered'))
          under.at?.focus({ preventScroll: true })
        } else {
          page = undefined
          shade.hidden = true
          shade.replaceChildren()
        }
        const next = pause ? waiting : []
        if (pause) {
          paused = false
          waiting = []
        }
        resolve(value)
        if (!leaving) next.forEach((open) => open())
      }
      function seen(b: HTMLElement) {
        b.focus({ preventScroll: true })
        b.scrollIntoView({ block: 'nearest' })
      }
      /** Up and down read the page: the next button if it is close, else a step through the text. */
      function read(way: 1 | -1, buttons: HTMLElement[], i: number) {
        if (way > 0 ? body.scrollHeight - body.scrollTop - body.clientHeight <= 2 : body.scrollTop <= 2) return false
        const view = body.getBoundingClientRect(), step = body.clientHeight * 0.4
        const inside = buttons.filter((b) => body.contains(b))
        const at = inside.indexOf(buttons[i]!)
        const next = at >= 0 ? inside[at + way] : way > 0 ? inside.find((b) => b.getBoundingClientRect().top >= view.top) :
          inside.findLast((b) => b.getBoundingClientRect().bottom <= view.bottom)
        const r = next?.getBoundingClientRect()
        if (next && r && (way > 0 ? r.bottom <= view.bottom + step : r.top >= view.top - step)) seen(next)
        else {
          body.scrollTop += way * step
          // the focus never stays on something that has been read past: it waits on the bar
          const held = at >= 0 ? inside[at]!.getBoundingClientRect() : undefined
          if (held && (held.top < view.top || held.bottom > view.bottom)) (foot.querySelector<HTMLElement>('button:enabled') ?? sheet).focus({ preventScroll: true })
        }
        return true
      }
      const main = () => sheet.querySelector<HTMLButtonElement>('button[autofocus]') ?? sheet.querySelector<HTMLButtonElement>('button:enabled')
      function focus() {
        seen(main() ?? sheet)
      }
      let more = () => {}
      /** An empty page with a heading. On a menu it scrolls with the rest; on other pages it stays at the top. */
      function clear(heading: string, fixed = !/^(title|menu)/.test(style)) {
        sheet.replaceChildren()
        sheet.classList.add('framed')
        head = add(sheet, 'div', '', 'head')
        body = add(sheet, 'div', '', 'body')
        more = moreMark(sheet, body)
        foot = add(sheet, 'div', '', 'foot')
        add(fixed ? head : body, 'h1', heading)
      }
      function arrive() {
        if (!foot.childElementCount) foot.remove()
        focus()
        body.scrollTop = sheet.scrollTop = 0
        const at = document.activeElement
        // a page is read from the top: is its first button further down, the one in the bar has the focus until somebody goes there
        if (at instanceof HTMLElement && body.contains(at) && at.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom) {
          const bar = foot.querySelector<HTMLButtonElement>('button:enabled')
          if (bar) bar.focus({ preventScroll: true })
          else at.scrollIntoView({ block: 'nearest' })
        }
        more()
      }
      function draw() {
        back = undefined
        bind = undefined
        clear(title)
        build(body, done, foot, head)
        if (pause || style === 'title') {
          const b = button(body, 'Settings', () => {
            clear('Settings', true)
            back = draw
            controls(body, foot, steps, (code) => (bind = code))
            button(foot, 'Back', draw)
            arrive()
          })
          if (pause) body.insertBefore(b, b.previousSibling)
        }
        arrive()
      }
      function listen() {
        const { signal } = ac
        const changed = () => more()
        let kept: ReturnType<typeof setTimeout> | undefined
        const grown = new MutationObserver(changed)
        grown.observe(sheet, { childList: true, subtree: true, characterData: true })
        signal.addEventListener('abort', () => grown.disconnect())
        window.addEventListener('resize', changed, { signal })
        sheet.addEventListener('load', changed, { capture: true, signal }) // the photograph makes the page longer
        void document.fonts.ready.then(changed)
        window.addEventListener(
          'keydown',
          (e) => {
            e.stopImmediatePropagation()
            e.preventDefault()
            if (e.repeat) return
            if (performance.now() < ready) {
              // the night card keeps an early press: it begins as soon as the page listens
              if (style === 'menu card' && !kept && (e.key === 'Enter' || ['Space', settings.keys.use].includes(e.code))) {
                kept = setTimeout(() => main()?.click(), ready - performance.now())
                signal.addEventListener('abort', () => clearTimeout(kept))
              }
              return
            }
            if (e.code === carried.code && performance.now() < deaf) {
              deaf = Math.max(deaf, performance.now() + 900)
              return
            }
            if (bind) {
              const change = bind
              bind = undefined
              change(e.isTrusted ? e.code : '') // a controller has no key to give
              return
            }
            // the key that rolls the scroll out rolls it up; with Shift it goes back a button
            if (e.key === 'Escape' || (style === 'scroll journal' && e.code === settings.keys.scroll && !e.shiftKey)) {
              if (back) back()
              else if (style === 'prep') void api.pause().then((r) => { if (r === 'title') dispatchEvent(new CustomEvent('ym:leave')) })
              else if (style !== 'title') done(escape!)
              return
            }
            const buttons = [...sheet.querySelectorAll<HTMLElement>('button:enabled, a[href]')]
            const i = buttons.findIndex((b) => b === document.activeElement)
            if (['PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) {
              const s = body
              s.scrollTop =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? s.scrollHeight
                    : s.scrollTop + s.clientHeight * 0.75 * (e.key === 'PageUp' ? -1 : 1)
              return
            }
            const value = buttons[i] && steps.get(buttons[i])
            if (value && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return value(e.key === 'ArrowLeft' ? -1 : 1)
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && read(e.key === 'ArrowDown' ? 1 : -1, buttons, i)) return
            if (['Tab', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
              const step = e.shiftKey || ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1
              const next = buttons[(i + step + buttons.length) % buttons.length]
              if (next) seen(next)
            // a click on the paper or beside it takes the focus off every button: the keys then press the main one
            } else if (e.key === 'Enter' || ['Space', settings.keys.use].includes(e.code)) (buttons[i] ?? main())?.click()
          },
          { capture: true, signal },
        )
        // the second click of a double click was meant for the page before
        window.addEventListener('click', (e) => { if (e.detail > 1 && performance.now() < ready) e.stopImmediatePropagation() }, { capture: true, signal })
        window.addEventListener('mousedown', (e) => e.stopImmediatePropagation(), { capture: true, signal })
        window.addEventListener('wheel', (e) => {
          e.stopImmediatePropagation()
          // beside the text the wheel still turns the page
          if (!(e.target instanceof Node && body.contains(e.target))) body.scrollTop += e.deltaY
        }, { capture: true, signal })
      }
      sheet.addEventListener('ym:uncovered', () => {
        ac = new AbortController()
        page = ac
        listen()
      })
      draw()
      listen()
    })
  }
  function controls(body: HTMLElement, foot: HTMLElement, steps: WeakMap<Element, (by: number) => void>, capture: (cb: (code: string) => void) => void) {
    function changed() {
      scale()
      host.changed(structuredClone(settings))
    }
    /** Two columns, read down the first and then down the second, so that up and down go from row to row. */
    const columns = (list: HTMLElement) => (list.style.gridTemplateRows = `repeat(${Math.ceil(list.childElementCount / 2)}, auto)`)
    const list = add(body, 'div', '', 'controls')
    function cycle<K extends keyof Settings>(k: K, name: string, values: Settings[K][]) {
      const show = (v: unknown) => (v === true ? 'On' : v === false ? 'Off' : k === 'sensitivity' || k === 'keyTurn' ? '×' + v : k === 'fov' ? v + '°' : typeof v === 'number' ? Math.round(v * 100) + '%' : String(v)[0]!.toUpperCase() + String(v).slice(1))
      const label = () =>
        name + '   ·   ' + show(settings[k])
      const set = (i: number) => {
        settings[k] = values[i]!
        b.textContent = label()
        changed()
        b.scrollIntoView({ block: 'nearest' }) // larger letters move the row
      }
      // Enter goes round, left and right stop at the ends
      const b = button(list, label(), () => set((values.indexOf(settings[k]) + 1) % values.length))
      steps.set(b, (by) => set(Math.max(0, Math.min(values.length - 1, values.indexOf(settings[k]) + by))))
    }
    for (const k of ['master', 'music', 'sound', 'voice'] as const)
      cycle(k, { master: 'Volume', music: 'Music', sound: 'Sounds', voice: 'Voices' }[k], [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.65, 0.7, 0.8, 0.9, 1])
    cycle('textSize', 'Text size', SIZES)
    cycle('textSpeed', 'Text speed', ['normal', 'instant', 'slow'])
    cycle('captions', 'Sound captions', [false, true])
    cycle('reducedMotion', 'Reduced motion', [false, true])
    cycle('singlePress', 'Press instead of hold', [false, true])
    cycle('sensitivity', 'Mouse speed', [0.3, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2])
    cycle('keyTurn', 'Turning with keys', [0.4, 0.6, 0.8, 1, 1.25, 1.5])
    cycle('invertY', 'Invert mouse', [false, true])
    cycle('keepPockets', 'Keep pockets and money on screen', [false, true])
    cycle('plainHeadings', 'Plain headings', [false, true])
    cycle('quality', 'Graphics', ['low', 'medium', 'high'])
    cycle('dot', 'Dot', ['normal', 'large'])
    cycle('brightness', 'Brightness', [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4])
    cycle('fov', 'Field of view', [55, 58, 62, 66, 70, 75, 80, 85])
    const full = () => 'Full screen   ·   ' + (document.fullscreenElement ? 'On' : 'Off')
    const screen = button(list, full(), () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => (screen.textContent = full()), () => {}))
    screen.disabled = !document.fullscreenEnabled
    columns(list)
    add(body, 'small', 'Reduced motion: the view does not bob or sway, the screen fades instead of sliding, and things drift more slowly.', 'motion')
    add(body, 'small', 'Keep pockets and money on screen: what you carry, and what’s in the till, don’t fade away.', 'motion')
    add(body, 'small', 'Plain headings: titles and names in the same letters as the rest.', 'motion')
    add(body, 'h2', 'Keys')
    const keys = add(body, 'div', '', 'controls')
    const actions = { forward: 'Walk forward', back: 'Walk back', left: 'Step left', right: 'Step right', turnLeft: 'Turn left', turnRight: 'Turn right', lookUp: 'Look up', lookDown: 'Look down', use: 'Use', putBack: 'Put back', scroll: 'Open the scroll' }
    const all = Object.keys(actions) as (keyof typeof actions)[]
    function drawKeys() {
      keys.replaceChildren()
      for (const action of all) {
        const b = button(keys, actions[action] + '   ·   ' + keyLabel(settings.keys[action]), () => {
          keys.querySelectorAll('button').forEach((key) => (key.disabled = true))
          b.textContent = 'Press a key'
          capture((code) => {
            if (code && code !== 'Escape' && !/^Digit[1-8]$/.test(code) && !/^(Meta|Control|Alt)/.test(code)) {
              const other = all.find((a) => settings.keys[a] === code)
              if (other) settings.keys[other] = settings.keys[action]
              settings.keys[action] = code
              changed()
            }
            drawKeys()
            keys.querySelectorAll('button')[all.indexOf(action)]?.focus()
          })
        })
      }
      columns(keys)
    }
    drawKeys()
    add(body, 'small', '1–8   Take out, again to put away       ·       Mouse wheel   Change item       ·       Esc   Cancel', 'keyHelp')
    button(foot, 'Back to default keys', () => {
      settings.keys = structuredClone(defaultSettings.keys)
      changed()
      drawKeys()
    })
  }
  const api: GameUi = {
    get modal() {
      return !shade.hidden
    },
    async openBook(old) {
      const [choice, pages] = await Promise.all([saves.choice().catch(() => null), saves.album().catch(() => [])])
      if (old?.done && old.photoPending === undefined && !pages.length) old.photoPending = true
      for (;;) {
        let replay = false
        revisit = choice ? () => { replay = true } : undefined
        const pick = await this.title({ canContinue: !!old && (!old.done || !!old.photoPending),
          done: !!old?.done, night: old?.night ?? 1, page: pages.length > 0 })
        revisit = undefined
        if (replay) return choice
        if (pick !== 'page') return pick === 'continue' ? old : null
        const index = pages.length === 1 ? 0 : await show<number>('Photographs', (p, done) => {
          const album = add(p, 'div', '', 'album')
          pages.forEach(({ state, picture }, i) => {
            const b = button(album, '', () => done(i))
            const img = add(b, 'img')
            img.src = picture
            img.alt = ''
            add(b, 'span', endingName(state))
          })
          button(p, 'Back', () => done(-1))
        }, -1, 'scroll')
        const page = pages[index]
        if (page) await this.ending(page.state, page.picture)
      }
    },
    async guide(e, job) {
      let show = false
      showTarget = () => { show = true }
      jobHint = job
      try {
        await this.scroll(e.s, clues(e, job, settings.singlePress), () => {
          e.s.hintsUsed++
          void saves.store(e.s).catch(() => this.toast('save', 'The scroll couldn’t be saved.'))
        })
        return show
      } finally {
        showTarget = undefined
        jobHint = undefined
      }
    },
    mark(x, y) {
      const ring = add(root, 'div', '', 'inkRing')
      ring.style.left = Math.max(4, Math.min(96, x)) + '%'
      ring.style.top = Math.max(6, Math.min(94, y)) + '%'
      setTimeout(() => ring.remove(), 2200)
    },
    beside(text, x, y) {
      root.querySelectorAll('.beside').forEach((e) => e.remove())
      const word = add(root, 'div', text, 'beside paper')
      word.style.left = Math.max(12, Math.min(88, x)) + '%'
      word.style.top = Math.max(8, Math.min(80, y)) + '%'
      setTimeout(() => word.remove(), 2400)
    },
    point(where) {
      root.querySelectorAll('.point').forEach((e) => e.remove())
      const arrow = add(root, 'div', '', 'point paper'), until = performance.now() + 6000
      function turn() {
        const { yaw, pitch } = where(), side = Math.abs(yaw) > 0.3 ? (yaw > 0 ? 'left' : 'right') : Math.abs(pitch) > 0.22 ? (pitch > 0 ? 'up' : 'down') : ''
        if (!side || !arrow.isConnected || performance.now() > until) return arrow.remove()
        arrow.dataset.side = side
        arrow.textContent = { left: '← Left', right: 'Right →', up: '↑ Up', down: '↓ Down' }[side]
        requestAnimationFrame(turn)
      }
      turn()
    },
    face(on, from = 1, to = 1) {
      facing = on && to < 1 ? [from, to] : null
      if (asked && overFace(note.classList.contains('right'))) swap()
    },
    title(o) {
      return show<'continue' | 'new' | 'page'>(
        'Yonaka Mart',
        (p, done) => {
          if (o.done) add(p, 'p', 'The scroll is finished.')
          if (o.canContinue)
            button(p, o.done ? 'Finish the photograph' : 'Continue · Night ' + o.night, () => done('continue'))
          if (revisit) button(p, 'Choose again · Night 14', () => { revisit?.(); done('continue') })
          if (o.page) button(p, 'The last page', () => done('page'))
          const start = button(p, 'New game', () => {
            if ((o.canContinue || o.done || revisit) && start.textContent === 'New game') {
              start.textContent = 'Begin again at night one?'
              const warning = add(p, 'small', 'Your saved nights and last choice will go. The photographs stay.', 'warning')
              start.after(warning)
              start.onblur = () => { start.textContent = 'New game'; warning.remove() }
              return
            }
            done('new')
          })
          if (import.meta.env.DEV) dispatchEvent(new CustomEvent('ym:title', { detail: p })) // days.ts adds its line
        },
        undefined,
        'title',
      )
    },
    nightCard(n, title, resumed, woke) {
      heard = []
      till = undefined // another evening, or another game: nothing has come in or gone out yet
      asked = undefined
      wipe.dataset.weather = active?.weather
      return show<void>(
        'Night ' + inWords[n],
        (p, done) => {
          add(p, 'h2', title)
          button(p, resumed ? 'Continue' : woke ? 'Wake up' : 'Begin', () => {
            if (host.first?.()) host.changed(structuredClone(settings)) // kept as they are now, so this is asked once
            done()
          })
          if (n !== 1 || resumed || !host.first?.()) return
          add(p, 'small', 'Easy to read? Also in Settings.', 'first')
          const pair = add(p, 'div', '', 'pair')
          const choose = (label: () => string, turn: () => void) => { const b = button(pair, label(), () => { turn(); scale(); b.textContent = label() }) }
          choose(() => 'Text size   ·   ' + Math.round(settings.textSize * 100) + '%', () => (settings.textSize = SIZES[(SIZES.indexOf(settings.textSize) + 1) % SIZES.length]!))
          choose(() => 'Sound captions   ·   ' + (settings.captions ? 'On' : 'Off'), () => {
            settings.captions = !settings.captions
            example.classList.toggle('on', settings.captions)
          })
          const example = add(p, 'small', '(door chime, to your left)', 'example')
          example.classList.toggle('on', settings.captions)
        },
        undefined,
        'menu card',
        true,
      )
    },
    async say(who, text) {
      await talk(who, text, [])
    },
    ask: talk,
    want(who, text, sketch, alone) {
      if (active) active.stats['met.' + active.night + '.' + who] = 1
      asked = { who, text: plain(text), ...(sketch ? { sketch } : {}), ...(alone ? { alone } : {}) }
      if (ordered !== asked.text) note.classList.remove('right')
      ordered = asked.text
      pin()
    },
    unpause() {
      paused = false
      waiting = []
    },
    clear() {
      closeLine()
      asked = undefined
      pin()
    },
    prompt(t: string | null, low: boolean = false, below: number = 0, thought: boolean = false) {
      const top = Math.round(Math.min((innerHeight * Math.min(78, Math.max(low ? 69 : 65, Math.round(below)))) / 100, floor())) + 'px'
      if (prompt.style.top !== top) prompt.style.top = top
      bag.classList.toggle('told', !!t?.includes('Put back')) // said once is enough
      root.classList.toggle('someone', low) // the dot steps back from a face
      // no key is shown for what the key does nothing with
      set(prompt, !t ? '' : thought || / (is|are) in your hand   ·/.test(t) ? t : keyName(settings.keys.use) + '   ' + t)
    },
    resting(on) {
      root.classList.toggle('resting', on)
    },
    handTip(t, more = {}) {
      clearTimeout(tipTimer)
      if (t === null) recalled = false
      working = t === null ? null : { t, ...more }
      tip.classList.toggle('job', !!working)
      // the pockets wait until the hands have gone, also when the line has
      bag.style.visibility = yen.style.visibility = working ? 'hidden' : ''
      const { tried = 0, brief = '', state = '' } = more, line = !t || tried < 2 || recalled ? t : brief
      // leaving one of the three jobs cancels nothing; otherwise Esc is told the first time only
      const esc = handing ? 'Esc to have it done for you' : !tried || recalled ? 'Esc to stop' : ''
      set(tip, handTip(line, settings, esc) ?? (t && handing ? esc : ''))
      // how far it is, or the whole line while a shorter one is shown: for a screen reader
      set(unseen, state || (t && line !== t ? handTip(t, settings) ?? '' : ''))
    },
    pockets() {
      if (active?.bag.length) linger(bag, 2000)
    },
    purse(on) {
      yen.classList.toggle('stay', on)
    },
    shy(on) {
      if (on) swap()
    },
    notePlace() {
      if (place === undefined && !hud.hidden) {
        const b = note.getBoundingClientRect()
        place = b.height ? [b.left / innerWidth, b.top / innerHeight, b.right / innerWidth, b.bottom / innerHeight] : null
      }
      return place ?? null
    },
    slip(ids) {
      dropSlip()
      const sheet = add(alerts, 'div', '', 'paper slip'), off = new AbortController(), own = slip = { sheet, off, timer: 0 }
      sheet.classList.toggle('still', settings.reducedMotion)
      alerts.prepend(sheet)
      const rows = ids.map((id) => {
        const row = add(sheet, 'div', '', 'job')
        add(row, 'span', prepJobs[id]!.name)
        return row
      })
      return {
        at(i, byHand) {
          handing = byHand
          rows.forEach((row, n) => row.classList.toggle('now', n === i))
        },
        done(i) {
          handing = false
          sheet.querySelector('small')?.remove()
          rows[i]!.classList.remove('now')
          rows[i]!.classList.add('done')
          add(rows[i]!, 'small', prepJobs[ids[i]!]!.does)
        },
        end() {
          if (slip !== own) return
          const since = performance.now() + 700 // whoever was still pressing at the work has not asked for it to go
          const go = (e: Event) => { if (slip === own && e.timeStamp > since && !(e as KeyboardEvent).repeat) dropSlip() }
          for (const type of ['keydown', 'mousedown']) addEventListener(type, go, { capture: true, signal: off.signal })
          own.timer = window.setTimeout(dropSlip, 4000)
        },
      }
    },
    tip(t) {
      // whoever has seen a second night, or walked before, knows how to walk
      if (t?.includes(' to walk ') && ((active?.night ?? 1) > 1 || local.get('yonaka-taught')?.split(' ').includes('walk'))) t = null
      tip.classList.remove('job')
      set(tip, t ?? '')
      // while the lesson speaks of the pockets they are there to be seen
      if (t?.includes('what you hold')) linger(bag, 12000)
      else if (staying.get(bag)! > 4000) linger(bag, 1000)
      // a lesson is read in a few seconds; it does not stand there all night
      clearTimeout(tipTimer)
      if (t) tipTimer = window.setTimeout(() => set(tip, ''), 12000)
    },
    hud(s, row, back) {
      active = s
      inRow = row
      canReturn = !!back
      s.stats['served.' + s.night] ??= s.night === 1 ? 0 : s.served
      s.stats['earned.' + s.night] ??= s.night === 1 ? 0 : (s.stats.earned ?? 0)
      for (const r of s.rooms) s.stats['room.' + r] ??= s.night
      // the hour, for a moment, when it changes; the scroll has it the rest of the time
      const now = 'Night ' + inWords[s.night] + '   ·   ' + (clock[s.phase] ?? s.phase)
      if (time.textContent !== now) {
        time.textContent = now
        heard = []
        time.classList.remove('gone')
        clearTimeout(timeTimer)
        timeTimer = window.setTimeout(() => time.classList.add('gone'), 5000)
      }
      set(yen, '¥' + s.yen.toLocaleString('en-US'))
      if (till !== undefined && till !== s.yen && !s.people.some((p) => (p.place ?? s.place) === s.place)) linger(yen)
      till = s.yen
      // money is for where it changes hands: in the shop, and at the stall in the street
      yen.hidden = !(s.place === 'shop' || (s.place === 'street' && s.shown.includes('stall')))
      set(reading, readings[s.bag[s.held] ?? ''] ?? '')
      const places = row ?? s.bag.map((_, i) => i), key = [s.held, canReturn, places].join() + ':' + s.bag.map(id => id + countInBag(s, id)).join(',')
      if (key !== bagKey) {
        bagKey = key
        bag.replaceChildren()
        const start = pocketStart(places.indexOf(s.held))
        places.slice(start, start + POCKETS).forEach((place, i) => {
          const id = s.bag[place]!, slot = add(bag, 'span', '', 'paper ' + (place === s.held ? 'held' : ''))
          slot.dataset.item = id
          add(slot, 'i', String(i + 1))
          slot.append(id === 'hat_bundle' ? 'Hats' : items[id]?.name ?? id)
          const n = countInBag(s, id)
          if (n > 1 || id === 'hat_bundle') add(slot, 'b', ' ×' + n)
          if (place === s.held && canReturn) write(add(slot, 'em', ''), keyName(returnKey(settings.keys)) + '  Put back')
        })
        if (places.length > POCKETS) write(add(bag, 'small', '', 'paper'), (touched.pad ? 'Ⓛ Ⓡ · ' : 'Wheel · ') + (1 + start / POCKETS) + ' / ' + Math.ceil(places.length / POCKETS))
        root.style.setProperty('--bag', bag.offsetHeight + 'px')
      }
    },
    visible(on) {
      hud.hidden = !on
      if (!on) dropSlip()
      if (on) {
        wake()
        pin()
      }
    },
    toast(kind, t) {
      const tag = add(alerts, 'div', '', 'paper ' + kind)
      write(tag, t)
      setTimeout(() => tag.remove(), 3200)
    },
    caption(t: string, turn?: number) {
      if (settings.captions) {
        const off = Math.abs(turn ?? 0), side = turn === undefined ? '' : off <= 0.6 ? 'ahead' : off >= 2.35 ? 'behind' : turn > 0 ? 'left' : 'right'
        const from = { '': '', ahead: 'ahead of you', behind: 'behind you', left: 'to your left', right: 'to your right' }[side]
        caption.textContent = from ? t.replace(/\)$/, ', ' + from + ')') : t
        caption.dataset.side = side
        clearTimeout(captionTimer)
        captionTimer = window.setTimeout(() => (caption.textContent = ''), 2600)
      }
    },
    prep() {
      dropSlip()
      // the last clerk's slip: a small drawing of each job, tonight's line about it, and a pencil ring round the ones you will do
      const pencil: Record<string, string> = {
        broth: 'M7 21H41L38 40H11ZM3 25H8M40 25H45M9 27Q24 31 39 27M27 22L40 5M14 15Q11 11 15 6M22 14Q19 10 23 5',
        windows: 'M6 6L42 5L43 42L6 43ZM24 6V42M6 24L42 23M11 18L19 10M29 39L39 28M33 40L40 33',
        lanterns: 'M17 8H31M18 41H30M17 8Q4 24 18 41M31 8Q44 24 30 41M11 17H37M9 25H39M12 33H36M24 8V2M24 41V46',
        floor: 'M39 3L26 25M16 25L35 31M16 25Q9 31 8 41Q11 43 13 39Q15 45 19 41Q21 46 25 42Q28 46 30 42Q35 40 35 31M20 30Q17 34 17 38M27 32Q25 36 25 39',
        kettle: 'M10 23Q12 14 24 14Q36 14 38 23L41 39H7ZM39 27L46 18M14 16Q16 4 24 4Q32 4 34 16M21 14Q24 9 27 14M10 30Q24 34 38 30',
      }
      const jobs = new Set<string>(), night = active?.night ?? 1, most = jobsBefore(night)
      return show<string[]>(
        'Before opening',
        (p, done, foot) => {
          const list = add(p, 'div', '', settings.reducedMotion ? 'still' : '')
          const start = button(foot, most === 1 ? 'Choose one job' : 'Choose three jobs', () => done([...jobs]))
          start.disabled = true
          for (const [id, j] of Object.entries(prepJobs)) {
            const b = button(list, j.name, () => {
              if (most === 1 && !jobs.has(id)) { jobs.clear(); for (const o of list.children) o.setAttribute('aria-pressed', 'false') } // the other one instead
              const full = jobs.size === most && !jobs.has(id)
              if (jobs.has(id)) jobs.delete(id)
              else if (jobs.size < most) jobs.add(id)
              b.setAttribute('aria-pressed', String(jobs.has(id)))
              start.disabled = jobs.size !== most
              start.textContent = start.disabled ? most === 1 ? 'Choose one job' : 'Choose ' + (3 - jobs.size) + ' more'
                : most === 1 ? 'Go and ' + prepJobs[[...jobs][0]!]!.name.toLowerCase() : full ? 'Three is plenty. Do these' : 'Do these three'
            })
            b.setAttribute('aria-pressed', 'false')
            b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${pencil[id]}"/><path class="ring" pathLength="1" d="M33 -4C12 -9 -6 5 -6 24C-6 45 11 54 28 53C46 52 55 39 54 22C53 5 40 -5 20 -5"/></svg>`)
            add(b, 'small', jobTonight(id, night))
          }
          if (night > 2) { // from the third night on the work goes by itself, unless you like doing it
            const by = button(foot, '', () => { local.set('yonaka-byhand', local.get('yonaka-byhand') === '1' ? '0' : '1'); say() })
            by.className = 'by'
            // both ways, and the ring round the one it will be
            const ways = [add(by, 'span', 'I’ll do it myself'), add(by, 'span', 'Watch my hands do it')]
            const say = () => { const own = local.get('yonaka-byhand') === '1'; ways.forEach((w, i) => w.classList.toggle('on', own === !i)); by.setAttribute('aria-label', ways[own ? 0 : 1]!.textContent!) }
            say()
          }
          const hint = button(foot, 'Look in the margin', () => {
            const id = [...jobs].at(-1)
            hint.textContent = ''
            add(hint, 'span', id ? prepJobs[id]!.text : 'There’s no wrong one. Clean windows bring people in. A clear pot and a full kettle please the ones who come.', 'clerkhand')
          })
        },
        undefined,
        'prep',
      )
    },
    scroll(s, hints, used) {
      return show<void>(
        'The scroll',
        (p, done, foot) => {
          let n = s.night === 14 && s.phase === 'dusk' && !hints.length && s.notes.some((x) => x.id === 'raincoat') ? 1 : s.night
          const nav = add(p, 'div', '', 'pages'),
            body = add(p, 'div', '', 'entries')
          const prev = button(nav, '‹ Earlier', () => {
              n--
              draw()
            }),
            number = add(nav, 'strong'),
            next = button(nav, 'Later ›', () => {
              n++
              draw()
            })
          function draw() {
            prev.disabled = n === 1
            next.disabled = n === s.night
            number.textContent = 'Night ' + inWords[n] + (n === s.night ? '   ·   ' + (clock[s.phase] ?? s.phase) : '')
            body.replaceChildren()
            const left = add(body, 'div'),
              right = add(body, 'div')
            if (n === s.night && asked) {
              add(left, 'h2', called(asked.who))
              add(left, 'p', asked.alone ?? asked.text)
              if (asked.sketch) left.append(moment(asked.sketch))
            }
            if (n === s.night && hints.length) {
              const key = (s.help?.step ?? '') + jobHint + hints.join('|')
              const saved = jobHint ? s.help?.jobs?.[jobHint] : s.help?.clues
              if (s.help || hinted.key !== key) hinted = { key, n: saved ?? 0 }
              if (!asked) add(left, 'h2', 'In the margin')
              const given = add(left, 'div', '', 'hints')
              given.setAttribute('aria-live', 'polite')
              const b = button(left, 'Look in the margin', () => {
                if (hinted.n >= hints.length) { showTarget?.(); done(); return }
                hinted.n++
                if (s.help && jobHint) (s.help.jobs ??= {})[jobHint] = hinted.n
                else if (s.help) s.help.clues = hinted.n
                used()
                reveal()
                if (b.isConnected) b.scrollIntoView({ block: 'nearest' })
                else close.focus({ preventScroll: true })
              })
              b.className = 'margin'
              function reveal() {
                // what you have been told stays on the page, newest last
                for (const hint of hints.slice(given.children.length, hinted.n)) add(given, 'p', hint, 'clerkhand')
                if (hinted.n >= hints.length && !showTarget) b.remove()
                else b.textContent = hinted.n >= hints.length ? 'Show me where' : hinted.n ? 'Read further down' : 'Look in the margin'
              }
              reveal()
              if (hinted.n) requestAnimationFrame(() => { if (b.isConnected) b.scrollIntoView({ block: 'nearest' }) }) // opened again: the next step is in sight
            }
            // a wrong thing offered twice gets the same answer twice: once on the page is enough
            const lately = n === s.night ? (s.exchange ?? heard).filter((x, i, all) => plain(x.text) !== asked?.text &&
              all.findLastIndex((y) => y.who === x.who && plain(y.text) === plain(x.text)) === i) : []
            if (lately.length) add(left, 'h2', 'Just now')
            for (const x of lately) {
              const row = add(left, 'p', '', x.who === '_' ? 'narration' : '')
              if (names[x.who]) add(row, 'strong', called(x.who) + ':')
              row.append((names[x.who] ? ' ' : '') + plain(x.text))
            }
            for (const kind of ['clerk', 'saw'] as const) {
              const notes = s.notes.filter((x) => x.night === n && x.kind === kind)
              if (notes.length) add(right, 'h2', kind === 'saw' ? 'What I saw' : 'The last clerk wrote')
              for (const note of notes) add(right, 'p', note.text)
            }
            const met = Object.keys(names).filter((id) => s.stats['met.' + n + '.' + id])
            if (met.length) {
              add(right, 'h2', 'Who came in')
              add(right, 'p', met.map((id, i) => (i ? called(id).replace(/^The /, 'the ') : called(id))).join(', '))
            }
            if (n === s.night && s.bag.length) {
              add(right, 'h2', 'In my pockets')
              add(right, 'p', s.bag.map((id) => {
                const many = countInBag(s, id)
                return (id === 'hat_bundle' ? 'Hats' : items[id]?.name ?? id) + (many > 1 || id === 'hat_bundle' ? ' ×' + many : '')
              }).join(', '))
              for (const id of s.bag) if (readings[id]) add(right, 'p', readings[id]!)
            }
            if (n === s.night && s.prep.length) {
              add(right, 'h2', 'Done before opening')
              add(right, 'p', s.prep.map((id) => prepJobs[id]!.name).join(', '))
            }
            if (s.rooms.length) {
              add(right, 'h2', 'Rooms')
              add(right, 'p', roomList(s, n))
            }
            if (!left.childElementCount && !right.childElementCount) add(left, 'p', 'Nobody has written here.', 'narration')
          }
          const close = button(foot, 'Roll up', () => done())
          draw()
          close.autofocus = true
        },
        undefined,
        'scroll journal',
      )
    },
    catalogue(s, buy) {
      return show<void>(
        'Head office’s list',
        (p, done, foot, head) => {
          orders(p, s, buy, head)
          button(foot, 'Close', () => done())
        },
        undefined,
        'scroll',
      )
    },
    async nightEnd(s: State, title: string, buy?: (id: string) => boolean, picture?: HTMLCanvasElement | null) {
      const listed = 'list'
      for (let first = true; ; first = false) {
        const next = await show<string | undefined>(
          'Night ' + inWords[s.night],
          (p, done, foot, head) => {
            add(head, 'h2', title)
            const tonight = s.notes.filter((x) => x.night === s.night), saw = tonight.filter((x) => x.kind === 'saw'),
              mine = saw.find((x) => x.id === 'mine_' + s.night) ?? saw.at(-1)
            // the page as it was painted, and under it your own line
            if (picture) {
              picture.setAttribute('role', 'img')
              picture.setAttribute('aria-label', 'The page you painted tonight')
              const page = add(p, 'figure', '', 'painted')
              page.append(picture)
              if (mine) add(page, 'figcaption', mine.text, 'mine')
            }
            const said = add(p, 'div', '', 'said')
            const clerk = tonight.filter((x) => x.kind === 'clerk').map((x) => `“${x.text}”`)
            if (clerk.length) add(said, 'p', (s.facts.haru ? 'Haru' : 'The last clerk') + ' wrote ' + clerk.join(' and '))
            const seen = saw.filter((x) => x !== mine).slice(-3).map((x) => add(said, 'p', x.text))
            if (!picture && mine) add(said, 'p', mine.text, 'mine')
            if (!said.childElementCount) said.remove() // the last page is the picture alone
            const met = (n: number) => Object.keys(names).filter((id) => s.stats['met.' + n + '.' + id])
            const before = new Set(Array.from({ length: s.night - 1 }, (_, i) => met(i + 1)).flat())
            const fresh = met(s.night).filter((id) => !before.has(id))
            if (fresh.length) add(p, 'p', 'New faces: ' + fresh.map((id) => names[id]!.replace(/^The /, 'the ')).join(', ') + '.', 'faces')
            if (buy) {
              const could = firstLook(s), b = button(foot, could.length ? '' : 'Head office’s list' + (first && withinReach(s) ? ' · enough for something new' : ''), () => done(listed))
              b.className = 'quiet'
              if (could.length) {
                b.classList.add('room')
                for (const id of could) b.append(sketch(id))
                const words = add(b, 'span', `There’s room for ${roomFor[could[0]!]}.`)
                add(words, 'small', 'Head office’s list')
              }
            }
            button(foot, 'Turn the page', () => done(undefined)).autofocus = true // so the key that turns the page never buys anything
            // everything you saw is in the scroll: here the oldest gives way when the window is small
            while (seen.length > 1 && p.scrollHeight > p.clientHeight + 1) seen.shift()!.remove()
          },
          undefined,
          'scroll nightPage',
          first,
        )
        if (next !== listed) return
        await api.catalogue(s, buy!)
      }
    },
    credits(list, live, shown) {
      // you have a page to yourself, and so has Haru, just before
      const alone = (who: string) => who === 'you' || who === 'clerk', pages: (typeof list)[] = []
      for (const c of list) { const last = pages.at(-1); if (last?.length === 1 && !alone(c.who) && !alone(last[0]!.who)) last.push(c); else pages.push([c]) }
      return roll(root, pages.map((page) => page.map((c) => ({ name: c.who === 'you' ? 'You' : names[c.who]!, text: c.text }))), { settings: () => settings, live, shown: (i) => shown(pages[i]!.map((c) => c.who)) })
    },
    credit(slip, live) {
      return roll(root, [[slip]], { settings: () => settings, live })
    },
    flash() {
      const f = add(root, 'div', '', settings.reducedMotion ? 'flash calm' : 'flash')
      f.onanimationend = () => f.remove()
    },
    ending(s, picture) {
      const keep = s.facts.ending === 'keep',
        travel = s.facts.ending === 'travel'
      return show<void>(
        endingName(s),
        (p, done, foot) => {
          const morning = add(p, 'div', '', 'morning')
          add(
            morning,
            'p',
            keep
              ? 'Haru is in the window seat, and has asked twice whether customers may help.'
              : travel
                ? 'You can see the shop from the bend in the road. Haru is waving a tea towel.'
                : 'You’re on the platform, with a bento. You can hear the door chime from here.',
          )
          if (picture) {
            const frame = add(morning, 'figure', '', 'photo'),
              img = document.createElement('img')
            img.src = picture
            img.alt = 'Everybody in front of the shop, on the last morning'
            frame.append(img)
            const caption = add(frame, 'figcaption', 'Before breakfast   ·   '),
              keep = document.createElement('a')
            keep.className = 'keep'
            keep.textContent = 'Keep the photograph'
            keep.href = picture
            keep.download = 'yonaka-mart.webp'
            caption.append(keep)
          }
          // your own line from the margin of every night, or else the last thing you saw
          const list = add(p, 'div', '', 'fourteen')
          for (let n = 1; n <= 14; n++) {
            const seen = s.notes.filter((x) => x.night === n && x.kind === 'saw'), saw = seen.find((x) => x.id === 'mine_' + n) ?? seen.at(-1)
            if (!saw) continue
            const row = add(list, 'p')
            add(row, 'strong', String(n))
            row.append(saw.text)
          }
          add(p, 'h2', 'Yonaka Mart')
          add(
            p,
            'p',
            'Made with three.js. Lettering by Yuji Boku, Yusei Magic, Zen Maru Gothic, Dela Gothic One and RocknRoll One.',
          )
          // the key that brought you here should not also take you away: it rests for a moment, every other key works at once
          if (performance.now() - carried.at < 10000) deaf = performance.now() + 3500
          button(foot, 'Close the book', () => done())
        },
        undefined,
        'scroll lastPage',
        true,
      )
    },
    pause() {
      return show<'resume' | 'title'>(
        'On a break',
        (p, done) => {
          button(p, 'Go on', () => done('resume'))
          button(p, 'Save and stop for now', () => done('title'))
          if (import.meta.env.DEV) dispatchEvent(new CustomEvent('ym:pause', { detail: p })) // notes.ts adds its line
        },
        'resume',
        'menu pause',
      )
    },
    async wipe(cover, soft = false) {
      wipe.hidden = false
      const frames = settings.reducedMotion || soft
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }]
      await wipe.animate(frames, { duration: soft ? 900 : 500, direction: cover ? 'normal' : 'reverse' }).finished
      wipe.hidden = !cover
    },
    error(text) {
      add(root, 'div', text, 'error paper')
    },
  }
  return api
}
