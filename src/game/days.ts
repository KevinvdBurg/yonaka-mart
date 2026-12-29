// "Go to a day", development only: any night, any part of it, to look at. In the pause menu, on the title page, or
// ?night=7&phase=break. The nights before are played without a screen (story/skip.ts). Looking writes nothing to the save.
import { audio } from './audio'
import { saves } from './save'
import { moreMark } from './ui/more'
import { book } from './story/book'
import { Engine, fresh, LAST, type State } from './story/engine'
import { skipDay } from './story/skip'

export const PARTS = [['evening', 'Evening'], ['two', 'After two'], ['break', 'The break'], ['dawn', 'Dawn']] as const
const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen']
const CSS = `
.ym.days { z-index: 41 }
body:has(> .ym.days) > .ym:not(.days) .shade > section { visibility: hidden }
.ym.days section.paper { width: min(92vw, 30em); padding: 0.9em 1.4em 1.1em; text-align: center; justify-self: center; margin: 0 }
.ym.days .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.35em }
.ym.days button { text-align: center; font-family: Sign }
.ym.days .grid button { padding: 0.4em 0 }
.ym.days .grid button[data-on] { box-shadow: inset 0 0 0 2px var(--red); color: var(--red) }
.ym.days .grid button[data-on]:focus { color: var(--cream) }
.ym.days .name { margin: 0.6em 0 0.5em; min-height: 1.4em }
.ym.days .parts { display: flex; gap: 0.35em; margin-bottom: 0.9em }
.ym .looking { margin: 0 0 0.3em; color: var(--red); font-family: Sign; text-align: center }
`
/** The parts a night has: only those get a button. */
export const partsOf = (night: number) => {
  const has = new Set(Object.entries(book.blocks).filter(([id]) => id === 'n' + night || id.startsWith(`n${night}/`)).flatMap(([, beats]) => beats.flatMap((b) => (b.t === 'phase' ? [b.name] : []))))
  return PARTS.filter(([p]) => has.has(p))
}
/** The state of the shop at the start of that part of that night. The same every time. */
export function dayState(night: number, phase: string): State | null {
  const e = new Engine(book, { ...fresh(1), seed: 1 })
  return skipDay(e, night, phase) ? e.s : null
}

const el = <K extends keyof HTMLElementTagNameMap>(parent: Node, tag: K, text = '', cls = '') => {
  const e = document.createElement(tag); e.className = cls; e.textContent = text; parent.appendChild(e); return e
}
const button = (parent: Node, text: string, act: () => void) => { const b = el(parent, 'button', text); b.type = 'button'; b.onclick = act; return b }

/** `jump` leaves whatever is going on and opens the book on what `pick` gives: a state, or nothing for the title page.
 *  Returns the state to open with when the address asks for a day. */
export function startDays(jump: (pick: () => Promise<State | null>) => void): State | undefined {
  el(document.head, 'style', CSS)
  /** The night being looked at, and the save's own writers, put aside meanwhile. */
  let looking = 0, own: Pick<typeof saves, 'store' | 'clear' | 'finish'> | null = null
  const sound = () => void audio.start().catch(() => {}) // only a click or a key may start it
  function lookAt(night: number) {
    looking = night
    own ??= { store: saves.store, clear: saves.clear, finish: saves.finish }
    Object.assign(saves, { store: () => Promise.resolve(), clear: () => Promise.resolve(), finish: () => Promise.resolve() })
  }
  function back() {
    looking = 0
    if (own) Object.assign(saves, own)
    own = null
  }
  let moving = false // from the click until the page is covered: a second click does nothing
  const go = (night: number, phase: string) => {
    if (moving) return true
    const state = dayState(night, phase); if (!state) return false
    sound(); shut(); moving = true
    jump(async () => { moving = false; lookAt(night); return state })
    return true
  }
  const home = () => {
    if (moving) return
    sound(); moving = true
    jump(async () => {
      moving = false; back()
      const mine = await saves.load().catch(() => null)
      return mine && (!mine.done || mine.photoPending) ? mine : null // nothing to continue: the title page
    })
  }

  // ---- the sheet ---------------------------------------------------------------------------------------------
  let root: HTMLElement | null = null, from: Element | null = null
  function shut() { if (!root) return; root.remove(); root = null; (from as HTMLElement | null)?.focus?.() }
  async function sheet() {
    from = document.activeElement
    const mine = looking || (window as unknown as { __game?: { playing: boolean; state?: State } }).__game
    const save = await saves.load().catch(() => null) // before anything is drawn: the page is there with its buttons or not at all
    let night = typeof mine === 'number' ? mine : (mine?.playing ? mine.state?.night : save?.night) ?? 1
    root?.remove()
    const size = saves.loadSettings().textSize
    root = el(document.body, 'div', '', 'ym days'); root.style.fontSize = 18 * size + 'px'; root.toggleAttribute('data-large', size > 1.4); root.toggleAttribute('data-huge', size > 1.6)
    const paper = el(el(root, 'div', '', 'shade'), 'section', '', 'paper framed')
    paper.setAttribute('role', 'dialog'); paper.setAttribute('aria-label', 'Go to a day')
    el(el(paper, 'div', '', 'head'), 'h2', 'Go to a day')
    const body = el(paper, 'div', '', 'body'), more = moreMark(paper, body), foot = el(paper, 'div', '', 'foot')
    const grid = el(body, 'div', '', 'grid'), name = el(body, 'p', '', 'name'), parts = el(body, 'div', '', 'parts')
    // on a game that has not been finished, a night not yet reached keeps its title to itself
    const reached = save?.done ? LAST : save?.night ?? 1
    const nights = Array.from({ length: LAST }, (_, i) => { const b = button(grid, String(i + 1), () => show(i + 1)); b.setAttribute('aria-label', 'Night ' + (i + 1)); return b })
    function show(n: number) {
      night = n
      nights.forEach((b, i) => { b.toggleAttribute('data-on', i + 1 === n); b.setAttribute('aria-current', String(i + 1 === n)) })
      name.textContent = n > reached ? `Night ${n}` : `Night ${WORDS[n - 1]}  ·  ${book.titles['n' + n] ?? ''}`
      parts.replaceChildren()
      for (const [phase, label] of partsOf(n)) button(parts, label, () => { if (!go(night, phase)) name.textContent = 'The story could not be played that far.' })
    }
    show(night)
    button(foot, 'Back', shut)
    nights[night - 1]!.focus()
    more()
  }
  addEventListener('ym:title', (e) => {
    back() // on the title page the save is the player's own again
    button((e as CustomEvent<HTMLElement>).detail, 'Go to a day', () => void sheet())
  })
  addEventListener('ym:pause', (e) => {
    const p = (e as CustomEvent<HTMLElement>).detail
    queueMicrotask(() => button(p, 'Go to a day', () => void sheet())) // last: after the Settings line the page adds itself
    if (!looking) return
    const mark = document.createElement('p'); mark.className = 'looking'; mark.textContent = `Day ${looking}, just looking`
    const unsaved = document.createElement('small'); unsaved.textContent = 'Nothing is saved while you look.'; mark.append(unsaved)
    p.querySelector('button')!.before(mark)
    queueMicrotask(() => button(p, 'Back to my own game', home)) // last, so the others stand where the hand expects them
    for (const b of p.querySelectorAll('button')) if (b.textContent === 'Save and stop for now') b.textContent = 'Go to title' // nothing is saved while looking
  })

  // ---- keys and mouse ----------------------------------------------------------------------------------------
  // Registered before the pages' own listeners, so while the sheet is open nothing reaches them or the game.
  addEventListener('keydown', (e) => {
    if (!root) return
    e.stopImmediatePropagation()
    if (e.code === 'Escape') { e.preventDefault(); shut(); return }
    const all = [...root.querySelectorAll('button')], i = all.indexOf(document.activeElement as HTMLButtonElement)
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.code as 'ArrowRight']
    const night = i >= 0 && i < LAST
    let to: number | null = null
    if (step) to = (i + step + all.length) % all.length
    else if (e.code === 'ArrowDown') to = night ? (i + 7 < LAST ? i + 7 : LAST) : all.length - 1
    else if (e.code === 'ArrowUp') to = night ? Math.max(i % 7, i - 7) : i === all.length - 1 ? LAST : Math.max(0, all.findIndex((b) => b.hasAttribute('data-on')))
    else if (e.code === 'Tab') to = (i + (e.shiftKey ? -1 : 1) + all.length) % all.length
    if (to !== null) { e.preventDefault(); all[to]!.focus() }
    else if (e.key !== 'Enter' && e.key !== ' ') e.preventDefault() // those two press the button in focus
    else if (e.repeat) e.preventDefault()
  }, true)
  for (const type of ['keyup', 'mousedown', 'mouseup', 'mousemove', 'wheel']) addEventListener(type, (e) => { if (root) e.stopImmediatePropagation() }, true)

  // ---- ?night=7&phase=break ----------------------------------------------------------------------------------
  const url = new URL(location.href), night = Number(url.searchParams.get('night') ?? 1), phase = url.searchParams.get('phase')
  if (!phase || !Number.isInteger(night) || night < 1 || night > LAST) return
  const state = dayState(night, phase); if (!state) { console.warn('no such part of a day', night, phase); return }
  // taken out of the address: after a reload the title page is there, with the player's own game
  url.searchParams.delete('phase'); url.searchParams.delete('night'); history.replaceState(history.state, '', url)
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, sound, { once: true, capture: true })
  lookAt(night)
  return state
}
