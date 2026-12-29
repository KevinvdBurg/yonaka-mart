import { make, type Order } from './hand'

self.onmessage = ({ data }: MessageEvent<Order>) => {
  const made = make(data), s = made.skin
  ;(self as unknown as { postMessage(v: unknown, move: Transferable[]): void }).postMessage({ name: data.name, made }, [s.position.buffer, s.normal.buffer, s.color.buffer, s.marks.buffer, s.open.buffer, s.index.buffer] as ArrayBuffer[])
}
