import { defaultSettings } from './ui/defaults'
import type { Settings } from './contracts'
import { local } from './local'
import { restorePockets, type State } from './story/engine'
import { items, wares, prepJobs, roomNames } from './story/items'

function record(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype
}
function strings(x: unknown, table?: object) {
  return Array.isArray(x) && x.every((v) => typeof v === 'string' && (!table || Object.hasOwn(table, v)))
}
function valid(s: unknown): s is State {
  if (
    !record(s) ||
    s.v !== 1 ||
    typeof s.done !== 'boolean' ||
    (s.fx !== undefined && typeof s.fx !== 'string') ||
    !(s.greeted === null || typeof s.greeted === 'string')
  )
    return false
  return (
    ['night', 'held', 'yen', 'served', 'hintsUsed', 'seed'].every((k) => Number.isSafeInteger(s[k])) &&
    Number(s.night) >= 1 &&
    Number(s.night) <= 14 &&
    ['phase', 'weather', 'mood', 'place', 'goal'].every((k) => typeof s[k] === 'string') &&
    ['shop', 'room', 'bridge', 'street', 'hill', 'stop', 'tower'].includes(String(s.place)) &&
    ['dusk', 'evening', 'two', 'break', 'dawn'].includes(String(s.phase)) &&
    strings(s.bag, items) &&
    Array.isArray(s.bag) &&
    Number(s.held) >= 0 &&
    Number(s.held) < Math.max(1, s.bag.length) &&
    ['bare', 'finalChoice', 'photoPending'].every(k => s[k] === undefined || typeof s[k] === 'boolean') &&
    (s.tower === undefined || record(s.tower)) &&
    (s.reminded === undefined || strings(s.reminded, items)) &&
    (s.portions === undefined || (record(s.portions) && Object.entries(s.portions).every(([id, list]) =>
      Object.hasOwn(items, id) && Array.isArray(list) && list.length > 0 && list.every(q => Number.isFinite(q) && q >= 0 && q <= 1)))) &&
    (s.exchange === undefined || (Array.isArray(s.exchange) && s.exchange.every(line =>
      record(line) && typeof line.who === 'string' && typeof line.text === 'string'))) &&
    (s.help === undefined || (record(s.help) && typeof s.help.step === 'string' && typeof s.help.shown === 'boolean' &&
      (s.help.jobs === undefined || (record(s.help.jobs) && Object.values(s.help.jobs).every(n => Number.isSafeInteger(n) && Number(n) >= 0))) &&
      Number.isSafeInteger(s.help.clues) && Number(s.help.clues) >= 0 && Number.isSafeInteger(s.help.failures) && strings(s.help.exits))) &&
    strings(s.owned, wares) &&
    strings(s.rooms, roomNames) &&
    strings(s.prep, prepJobs) &&
    strings(s.shown) &&
    strings(s.used) &&
    record(s.facts) &&
    Object.values(s.facts).every((v) => typeof v === 'string' || typeof v === 'boolean' || Number.isFinite(v)) &&
    record(s.stats) &&
    Object.values(s.stats).every(Number.isFinite) &&
    Array.isArray(s.statues) &&
    s.statues.length === 6 &&
    s.statues.every((v) => v === null || v === 'hat' || v === 'scarf') &&
    Array.isArray(s.frames) &&
    (s.done || s.frames.length > 0) &&
    s.frames.every((f) => record(f) && typeof f.b === 'string' && Number.isSafeInteger(f.i) && Number(f.i) >= 0) &&
    Array.isArray(s.people) &&
    s.people.every(
      (p) =>
        record(p) &&
        typeof p.who === 'string' &&
        typeof p.spot === 'string' &&
        (p.gift === undefined || (typeof p.gift === 'string' && Object.hasOwn(items, p.gift))) &&
        (p.place === undefined || typeof p.place === 'string'),
    ) &&
    Array.isArray(s.notes) &&
    s.notes.every(
      (n) =>
        record(n) &&
        typeof n.id === 'string' &&
        typeof n.text === 'string' &&
        Number.isInteger(n.night) &&
        (n.kind === 'saw' || n.kind === 'clerk'),
    )
  )
}
function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore, done: (v: T) => void) => void) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('yonaka', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('book')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('book', mode)
      db.close()
      let result: T
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(tx.error)
      run(tx.objectStore('book'), (v) => (result = v))
    }
  })
}
function read(previous = false) {
  return transaction<State | null>('readonly', (book, done) => {
    const latest = book.get('latest'),
      backup = book.get('previous')
    backup.onsuccess = () =>
      done(!previous && valid(latest.result) ? restorePockets(latest.result) : valid(backup.result) ? restorePockets(backup.result) : null)
  })
}
function write(snapshot: State | null) {
  return transaction<void>('readwrite', (book) => {
    if (!snapshot) {
      book.delete('latest')
      book.delete('choice')
      book.delete('previous') // a finished book stays on the shelf
      return
    }
    if (snapshot.finalChoice) book.put(snapshot, 'choice')
    const old = book.get('latest')
    old.onsuccess = () => {
      if (valid(old.result)) book.put(old.result, 'previous')
      book.put(snapshot, 'latest')
    }
  })
}
let tail = Promise.resolve()
let pending: { snapshot: State; promise: Promise<void> } | undefined
function queue(task: () => Promise<void>) {
  const result = tail.then(task)
  tail = result.catch(() => {})
  return result
}
const key = 'yonaka.settings'
const spare = ['KeyI', 'KeyK', 'KeyR', 'KeyF', 'KeyQ', 'KeyG', 'KeyB', 'KeyX', 'KeyV', 'KeyJ', 'KeyL', 'KeyU', 'KeyO', 'KeyZ', 'KeyC', 'PageUp', 'PageDown', 'Home', 'End', 'Comma', 'Period']
/** What the computer itself asks for. Choosing in the game wins, for good. */
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const stored = (): unknown => {
  try {
    return JSON.parse(local.get(key) ?? 'null')
  } catch {
    return null
  }
}
type Page = { state: State; picture: string }
function isPage(x: unknown): x is Page {
  return record(x) && valid(x.state) && typeof x.picture === 'string' && x.picture.length > 0
}

export const saves = {
  async load() {
    await tail
    return read()
  },
  async previous() {
    await tail
    return read(true)
  },
  async store(s: State) {
    if (!valid(s)) throw Error('Cannot save an invalid night.')
    const snapshot = structuredClone(s)
    // An answer in the same frame must never coalesce away the question.
    if (snapshot.finalChoice) {
      pending = undefined
      return queue(() => write(snapshot))
    }
    if (pending) {
      pending.snapshot = snapshot
      return pending.promise
    }
    const batch: { snapshot: State; promise: Promise<void> } = {
      snapshot,
      promise: queue(() => {
        if (pending === batch) pending = undefined
        return write(batch.snapshot)
      }),
    }
    pending = batch
    return batch.promise
  },
  clear() {
    pending = undefined
    return queue(() => write(null))
  },
  async choice() {
    await tail
    return transaction<State | null>('readonly', (book, done) => {
      const r = book.get('choice')
      r.onsuccess = () => done(valid(r.result) && r.result.finalChoice && r.result.night === 14 ? restorePockets(r.result) : null)
    })
  },
  /** Move the old photograph into the album in the same transaction as the new one. */
  finish(state: State, picture: string) {
    const page = { state: structuredClone(state), picture }
    if (!isPage(page)) return Promise.reject(Error('Missing photograph'))
    page.state.photoPending = false
    return queue(() => transaction<void>('readwrite', (book) => {
      const r = book.get('finished')
      r.onsuccess = () => {
        if (isPage(r.result) && (r.result.picture !== picture || r.result.state.facts.ending !== page.state.facts.ending)) {
          book.put(r.result, ['photo', Date.now(), crypto.randomUUID()])
        }
        book.put(page, 'finished')
        if (page.state.done) book.put(page.state, 'latest')
      }
    }))
  },
  async finished() {
    await tail
    return transaction<Page | null>('readonly', (book, done) => {
      const r = book.get('finished')
      r.onsuccess = () => done(isPage(r.result) ? r.result : null)
    })
  },
  async album() {
    await tail
    return transaction<Page[]>('readonly', (book, done) => {
      const last = book.get('finished'), older = book.getAll(IDBKeyRange.bound(['photo'], ['photo', []]))
      older.onsuccess = () => done([last.result, ...older.result.reverse()].filter(isPage))
    })
  },
  /** Nobody has chosen anything on this computer yet. */
  noSettings: () => !record(stored()),
  loadSettings(): Settings {
    const out = structuredClone(defaultSettings)
    out.reducedMotion = calm()
    try {
      const s = stored()
      if (!record(s)) return out
      for (const k of ['master', 'music', 'sound', 'voice', 'sensitivity'] as const) {
        const v = s[k]
        if (typeof v === 'number' && v >= (k === 'sensitivity' ? 0.3 : 0) && v <= (k === 'sensitivity' ? 2 : 1))
          out[k] = v
      }
      if (typeof s.keyTurn === 'number' && s.keyTurn >= 0.4 && s.keyTurn <= 1.5) out.keyTurn = s.keyTurn
      for (const k of ['captions', 'singlePress', 'invertY', 'reducedMotion', 'keepPockets', 'plainHeadings'] as const)
        if (typeof s[k] === 'boolean') out[k] = s[k]
      if (s.textSize === 1 || s.textSize === 1.25 || s.textSize === 1.5 || s.textSize === 1.75 || s.textSize === 2) out.textSize = s.textSize
      if (s.textSpeed === 'slow' || s.textSpeed === 'instant' || s.textSpeed === 'normal')
        out.textSpeed = s.textSpeed
      if (s.quality === 'low' || s.quality === 'medium' || s.quality === 'high') out.quality = s.quality
      if (s.dot === 'large') out.dot = s.dot
      if (typeof s.brightness === 'number' && s.brightness >= 0.8 && s.brightness <= 1.4) out.brightness = s.brightness
      if (typeof s.fov === 'number' && s.fov >= 55 && s.fov <= 85) out.fov = s.fov
      if (record(s.keys)) {
        const own = new Set<string>()
        for (const k of Object.keys(out.keys)) {
          const code = s.keys[k]
          if (typeof code === 'string' && /^[A-Za-z0-9]+$/.test(code) && code !== 'Escape') {
            Object.assign(out.keys, { [k]: code })
            own.add(k)
          }
        }
        // a key added since this player chose their own must not land on one of theirs
        const keys: Record<string, string> = out.keys
        for (const k of Object.keys(keys).filter((k) => !own.has(k)))
          if (Object.entries(keys).some(([other, code]) => other !== k && code === keys[k]))
            keys[k] = spare.find((code) => !Object.values(keys).includes(code))!
      }
    } catch {
      /* Storage may be disabled. */
    }
    return out
  },
  storeSettings(s: Settings) {
    const before = stored(),
      chosen = s.reducedMotion !== calm() || (record(before) && typeof before.reducedMotion === 'boolean')
    local.set(key, JSON.stringify(chosen ? s : { ...s, reducedMotion: undefined }))
  },
}
