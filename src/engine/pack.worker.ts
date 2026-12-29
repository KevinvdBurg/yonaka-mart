// Fetches a baked picture and packs it for the graphics chip (bc7.ts), away from the game itself.
import { encode, halve } from './bc7'

export type Order = { id: number; url: string; half: boolean }
export type Level = { data: Uint8Array<ArrayBuffer>; width: number; height: number }
export type Answer = { id: number; levels?: Level[]; error?: string }

/** Some browsers hand back altered pixels, so that pages cannot recognise a visitor. */
function honest() {
  const c = new OffscreenCanvas(16, 16).getContext('2d')!, colour = [18, 97, 203, 255]
  c.fillStyle = `rgb(${colour.slice(0, 3).join()})`; c.fillRect(0, 0, 16, 16)
  return c.getImageData(0, 0, 16, 16).data.every((v, i) => v === colour[i % 4])
}
async function pack({ url, half }: Order) {
  if (!honest()) throw Error('This browser changes the pixels it reads')
  const answer = await fetch(url); if (!answer.ok) throw Error('Missing picture ' + url)
  const map = await createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  let { width, height } = map
  const c = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!; c.drawImage(map, 0, 0); map.close()
  let rgba: Uint8Array | Uint8ClampedArray = c.getImageData(0, 0, width, height).data
  const levels: Level[] = []
  for (let first = true; ; first = false) {
    if (!(first && half)) levels.push({ data: encode(rgba, width, height), width, height })
    if (width === 1 && height === 1) return levels
    rgba = halve(rgba, width, height); width = Math.max(1, width >> 1); height = Math.max(1, height >> 1)
  }
}
addEventListener('message', async ({ data }: MessageEvent<Order>) => {
  const send = (a: Answer, own: Transferable[] = []) => postMessage(a, { transfer: own })
  try { const levels = await pack(data); send({ id: data.id, levels }, levels.map((l) => l.data.buffer)) } catch (e) { send({ id: data.id, error: String(e) }) }
})
