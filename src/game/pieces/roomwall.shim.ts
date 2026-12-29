// The woodblock printer (../print.ts) asks a page for its canvases, letters and pictures. A worker has no page: this gives it the same three things.
// It has to be read before ../print, so it is the first import of roomwall.worker.ts.
import brush from '../../../assets/fonts/web/YujiBoku-Regular.woff2?url'

const w = self as unknown as Record<string, unknown> & { fonts: FontFaceSet }
const letters = new FontFace('Brush', `url(${brush})`).load().then((f) => { w.fonts.add(f) }, () => {})
w.document = { createElement: () => new OffscreenCanvas(1, 1), fonts: { load: async (...a: [string, string]) => { await letters; return w.fonts.load(...a) } } }
/** Stands in for an <img>: a canvas can be drawn from just as well. */
w.Image = class {
  constructor() {
    const c = new OffscreenCanvas(1, 1)
    return Object.assign(c, { src: '', naturalWidth: 0, naturalHeight: 0, async decode(this: typeof c & { src: string; naturalWidth: number; naturalHeight: number }) {
      const b = await createImageBitmap(await (await fetch(this.src)).blob()); this.width = this.naturalWidth = b.width; this.height = this.naturalHeight = b.height; this.getContext('2d', { willReadFrequently: true })!.drawImage(b, 0, 0); b.close()
    } })
  }
}
