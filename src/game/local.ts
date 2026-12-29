/** Small things the browser remembers for us. It may refuse, or hand back something broken, and the shop opens all the same. */
export const local = {
  get(key: string) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* Then it is only remembered until the page closes. */
    }
  },
  /** A table of counts. Anything in it that is not a count is left out. */
  counts(key: string): Record<string, number> {
    try {
      const x: unknown = JSON.parse(this.get(key) ?? '{}')
      return Object.fromEntries(Object.entries(x ?? {}).filter(([, n]) => Number.isSafeInteger(n) && n >= 0))
    } catch {
      return {}
    }
  },
}
