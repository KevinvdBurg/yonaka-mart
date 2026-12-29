// Pulls the prints of the nights before, small, away from the game: cutting one takes longer than a frame.
import './roomwall.shim'
import { make, type PrintInput } from '../print'

export type Order = { list: { key: string; input: PrintInput }[]; w: number; h: number }
export type Answer = { key: string; night: number; picture: ImageBitmap | null }
self.onmessage = async ({ data }: MessageEvent<Order>) => {
  const post = (a: Answer) => (self as unknown as { postMessage(v: unknown, move: Transferable[]): void }).postMessage(a, a.picture ? [a.picture] : [])
  for (const { key, input } of data.list) {
    const p = await make(input).catch(() => null); let picture: ImageBitmap | null = null
    if (p) { const c = new OffscreenCanvas(data.w, data.h), g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(p.final, 0, 0, data.w, data.h); picture = c.transferToImageBitmap() }
    post({ key, night: input.night, picture })
  }
}
