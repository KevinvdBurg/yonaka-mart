import sizes from './sizes.json' // written by tools/pack/sizes.mjs

/** The models the title waits for. The rest comes while it is up. */
const FIRST = ['exterior', 'game_shop', 'game_room', 'game_lanes', 'game_stairs', 'game_props', 'game_rooms']
/** Of a picture with a small version the title only needs that one. */
export const small = (file: string) => { const f = file.replace('.webp', '.small.webp'); return f !== file && f in sizes ? f : null }
const wanted = new Map(Object.entries(sizes).filter(([f]) => !small(f) && FIRST.some((n) => f.startsWith(n + '.') || f.startsWith(n + '_'))))
const total = [...wanted.values()].reduce((a, b) => a + b, 0), got = new Map<string, number>()

/** For a loader's onProgress: this file has come in so far. Moves the bar on the first screen. */
export const coming = (file: string) => (e: { loaded: number }) => {
  const size = wanted.get(file), bar = document.getElementById('bar'); if (!size || !bar) return
  got.set(file, Math.min(size, e.loaded))
  const part = [...got.values()].reduce((a, b) => a + b, 0) / total
  bar.style.setProperty('--part', String(part)); bar.setAttribute('aria-valuenow', String(Math.round(part * 100)))
}
