// First thing in every worker of the download: what it would fetch, it asks the page for (files.ts).
const asked = new Map<number, (b: Blob | null) => void>(), fetched = self.fetch.bind(self); let next = 0
addEventListener('message', (e: MessageEvent) => {
  if (!e.data || typeof e.data !== 'object' || !('__have' in e.data)) return
  e.stopImmediatePropagation(); const { __have: blob, n } = e.data as { __have: Blob | null; n: number }; asked.get(n)?.(blob); asked.delete(n)
})
self.fetch = async (from, how) => {
  const name = /\/((?:models|art)\/[\w./-]+)$/.exec(from instanceof Request ? from.url : String(from))?.[1]; if (!name) return fetched(from, how)
  const blob = await new Promise<Blob | null>((done) => { asked.set(++next, done); (self as unknown as { postMessage(v: unknown): void }).postMessage({ __want: name, n: next }) })
  return blob ? new Response(blob) : new Response(null, { status: 404 })
}
export {}
