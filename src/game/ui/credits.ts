import type { Settings } from '../contracts'
import './credits.css'
export type Slip = { /** in the brush letter */ name?: string; text?: string; /** the name of the shop, by itself */ shop?: boolean }
type Host = { /** what the use key is now */ settings: () => Settings; /** The game went somewhere else. */ live: () => boolean; /** These slips are up now. */ shown?: (page: number) => void }

/** Names and lines on paper, one page after the other, as at the end of a film. Nobody has to press: a page stays for as long as it takes to read.
 *  The use key, Enter, Space or a click brings the next one; Esc is the way past all of them, and then the answer is false. */
export async function roll(root: HTMLElement, pages: Slip[][], host: Host): Promise<boolean> {
  const over = document.createElement('div'), off = new AbortController(), { signal } = off, wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000))
  over.className = 'credits'; over.setAttribute('role', 'status'); over.classList.toggle('still', host.settings().reducedMotion); root.append(over)
  let past = false, on = () => {}
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const next = [host.settings().keys.use, 'Enter', 'Space'].includes(e.code); if (!next && e.code !== 'Escape') return
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return
    if (!next) past = true; on()
  }, { capture: true, signal })
  over.addEventListener('mousedown', (e) => { if (e.button === 0) on() }, { signal })
  try {
    for (const [i, page] of pages.entries()) {
      if (past || !host.live()) break
      const row = document.createElement('div')
      for (const s of page) {
        const card = document.createElement('div'); card.className = 'paper' + (s.shop ? ' shop' : ''); row.append(card)
        if (s.name) card.append(Object.assign(document.createElement('h2'), { textContent: s.name }))
        if (s.text) card.append(Object.assign(document.createElement('p'), { textContent: s.text }))
      }
      over.append(row); host.shown?.(i)
      const letters = page.reduce((n, s) => n + (s.name?.length ?? 0) + (s.text?.length ?? 0), 0), slow = host.settings().textSpeed === 'slow' ? 1.5 : 1
      await Promise.race([wait((2.1 + letters / 24) * slow), new Promise<void>((r) => (on = r))]); on = () => {}
      row.classList.add('gone'); const fades = wait(0.45).then(() => row.remove()); if (!past) await Promise.race([fades, new Promise<void>((r) => (on = r))]); row.remove(); on = () => {}
    }
  } finally { off.abort(); over.remove() }
  return !past && host.live()
}
