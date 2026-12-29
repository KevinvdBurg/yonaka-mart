/**
 * For a controller: moves the focus the keyboard moves, presses it, or goes back. It speaks through the same
 * key listeners as the keyboard, so every page, the talk box and "Go to a day" answer it alike.
 */
export type Steer = 'up' | 'down' | 'left' | 'right' | 'activate' | 'back'
const keys: Record<Steer, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', activate: 'Enter', back: 'Escape' }
export function steer(what: Steer) {
  const key = keys[what], at = document.activeElement ?? document.body
  const ignored = at.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }))
  // a plain button nobody listens for is pressed by the browser on Enter, which a made-up key does not do
  if (ignored && what === 'activate' && at instanceof HTMLElement && at.matches('button, a[href]')) at.click()
  at.dispatchEvent(new KeyboardEvent('keyup', { key, code: key, bubbles: true }))
}
