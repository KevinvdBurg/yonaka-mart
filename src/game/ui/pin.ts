/**
 * The pinned order in at most three lines. The whole of it when it fits. Else the sentence that asks for the
 * thing stays, the others are added in their order as far as they fit, and "…" stands where one was left out.
 */
const asks = /\b(something|anything|please|got (any|anything|a)|give me|send|need|is there|I('ll| will| would|'d)( better)? (have|like|need|take|want))\b|\?["”’]?$/i
export const sentences = (text: string) => text.match(/[.!?…]*[^.!?…]+[.!?…]*["”’)]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [text]

export function fitOrder(text: string, fits: (t: string) => boolean) {
  if (fits(text)) return text
  const all = sentences(text)
  const request = Math.max(0, all.findIndex((x) => asks.test(x)))
  const kept = new Set([request])
  const written = () => all.map((x, i) => kept.has(i) ? x : '…').join(' ').replace(/…( …)+/g, '…')
  for (let i = 0; i < all.length; i++) {
    if (kept.has(i)) continue
    kept.add(i)
    if (!fits(written())) kept.delete(i)
  }
  const short = written()
  if (fits(short)) return short
  const words = short.split(' ') // the request alone is too long: cut at a word
  while (words.length > 1 && !fits(words.join(' ') + '…')) words.pop()
  return words.join(' ').replace(/[ ,…]+$/, '') + '…'
}
