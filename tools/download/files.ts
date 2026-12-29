// The download is opened as a file, and a page opened that way may not fetch what lies next to it. A script it may load.
// So every model and picture is a small script (game/files/...) that hands over its contents, and these stand-ins ask for it when the game does.
const PLACE = /\/((?:models|art)\/[\w./-]+)$/
type Box = Window & { __file: (name: string, data: string) => void }
const waiting = new Map<string, (data: string) => void>()
;(window as unknown as Box).__file = (name, data) => waiting.get(name)?.(data)

function bytes(data: string) {
  const quick = (Uint8Array as unknown as { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> }).fromBase64; if (quick) return quick.call(Uint8Array, data)
  const raw = atob(data), out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}
const KINDS: Record<string, string> = { webp: 'image/webp', json: 'application/json', glb: 'model/gltf-binary' }
const underway = new Map<string, Promise<Blob>>()
function file(name: string) {
  let p = underway.get(name)
  if (!p) underway.set(name, (p = new Promise<Blob>((done, fail) => {
    const s = document.createElement('script'); s.src = `game/files/${name}.js`
    waiting.set(name, (data) => done(new Blob([bytes(data)], { type: KINDS[name.split('.').pop()!] ?? 'application/octet-stream' })))
    s.onload = s.onerror = () => { waiting.delete(name); s.remove(); fail(Error('Missing file ' + name)) } // after it has handed over, failing does nothing any more
    document.head.append(s)
  }).finally(() => underway.delete(name))))
  return p
}
const wanted = (from: unknown) => PLACE.exec(from instanceof Request ? from.url : String(from))?.[1]

const fetched = window.fetch.bind(window)
window.fetch = async (from, how) => {
  const name = wanted(from); if (!name) return fetched(from, how)
  const blob = await file(name).catch(() => null)
  return blob ? new Response(blob, { headers: { 'Content-Length': String(blob.size) } }) : new Response(null, { status: 404 })
}

// <img src>, and waiting for it with decode()
const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!, { decode } = HTMLImageElement.prototype, coming = new WeakMap<HTMLImageElement, Promise<void>>()
Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(this: HTMLImageElement, to: string) {
  const name = wanted(to); if (!name) return src.set!.call(this, to)
  const p = file(name).then((blob) => { const at = URL.createObjectURL(blob); this.addEventListener('load', () => URL.revokeObjectURL(at), { once: true }); src.set!.call(this, at) })
  p.catch(() => this.dispatchEvent(new Event('error'))); coming.set(this, p)
} })
HTMLImageElement.prototype.decode = async function () { await coming.get(this); return decode.call(this) }

// A worker cannot load a script file either: it asks the page (worker.ts)
const Plain = window.Worker
window.Worker = class extends Plain {
  constructor(at: string | URL, how?: WorkerOptions) {
    super(at, how)
    this.addEventListener('message', (e: MessageEvent) => {
      const { __want: name, n } = (e.data ?? {}) as { __want?: string; n?: number }; if (!name) return
      e.stopImmediatePropagation(); void file(name).catch(() => null).then((blob) => this.postMessage({ __have: blob, n }))
    })
  }
}
export {}
