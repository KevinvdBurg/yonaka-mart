// Pictures in the form graphics chips keep them in: BC7, a quarter of the memory of plain colours. Only its mode 6, which suits soft paint:
// each block of 4 x 4 lies on one line between two colours, in 16 steps. Alpha is not kept; the baked pictures have none.

const WEIGHTS = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64]
/** The nearest step for every 256th of the way from one end to the other. */
const NEAREST = Uint8Array.from({ length: 257 }, (_, i) => WEIGHTS.reduce((best, w, s) => (Math.abs(w - i / 4) < Math.abs(WEIGHTS[best]! - i / 4) ? s : best), 0))
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v)
const seven = (v: number, bit: number) => { const n = (v - bit + 1) >> 1; return n < 0 ? 0 : n > 127 ? 127 : n }
/** The last bit of an end, which its three colours share: the one that leaves them closest. */
function last(r: number, g: number, b: number) {
  let off = 0
  for (let p = 0; p < 2; p++) { const x = seven(r, p) * 2 + p - r, y = seven(g, p) * 2 + p - g, z = seven(b, p) * 2 + p - b; off += (p ? -1 : 1) * (x * x + y * y + z * z) }
  return off > 0 ? 1 : 0
}

/** `rgba` is width x height x 4 bytes. Sides that are not a multiple of four repeat their last row. */
export function encode(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number): Uint8Array<ArrayBuffer> {
  const across = Math.ceil(width / 4), down = Math.ceil(height / 4), out = new Uint8Array(across * down * 16), words = new Uint32Array(out.buffer)
  const px = new Uint8Array(48), step = new Uint8Array(16)
  for (let by = 0, at = 0; by < down; by++) for (let bx = 0; bx < across; bx++, at += 4) {
    let mr = 0, mg = 0, mb = 0, same = true
    for (let y = 0, i = 0; y < 4; y++) {
      const row = Math.min(height - 1, by * 4 + y) * width
      for (let x = 0; x < 4; x++, i += 3) {
        const s = (row + Math.min(width - 1, bx * 4 + x)) * 4, r = rgba[s]!, g = rgba[s + 1]!, b = rgba[s + 2]!
        px[i] = r; px[i + 1] = g; px[i + 2] = b; mr += r; mg += g; mb += b
        if (r !== px[0] || g !== px[1] || b !== px[2]) same = false
      }
    }
    mr /= 16; mg /= 16; mb /= 16
    let r0 = mr, g0 = mg, b0 = mb, r1 = mr, g1 = mg, b1 = mb
    if (!same) {
      // the direction in which the colours of this block differ most
      let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0
      for (let i = 0; i < 48; i += 3) { const r = px[i]! - mr, g = px[i + 1]! - mg, b = px[i + 2]! - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b }
      const red = rr >= gg && rr >= bb, green = !red && gg >= bb
      let x = red ? rr : green ? rg : rb, y = red ? rg : green ? gg : gb, z = red ? rb : green ? gb : bb
      for (let n = 0; n < 3; n++) { const a = rr * x + rg * y + rb * z, b = rg * x + gg * y + gb * z, c = rb * x + gb * y + bb * z, l = Math.sqrt(a * a + b * b + c * c) || 1; x = a / l; y = b / l; z = c / l }
      let from = Infinity, to = -Infinity
      for (let i = 0; i < 48; i += 3) { const d = (px[i]! - mr) * x + (px[i + 1]! - mg) * y + (px[i + 2]! - mb) * z; if (d < from) from = d; if (d > to) to = d }
      r0 = clamp(mr + x * from); g0 = clamp(mg + y * from); b0 = clamp(mb + z * from); r1 = clamp(mr + x * to); g1 = clamp(mg + y * to); b1 = clamp(mb + z * to)
    }
    let p0 = last(r0, g0, b0), p1 = same ? p0 : last(r1, g1, b1)
    let R0 = seven(r0, p0), G0 = seven(g0, p0), B0 = seven(b0, p0), R1 = seven(r1, p1), G1 = seven(g1, p1), B1 = seven(b1, p1)
    const r = R0 * 2 + p0, g = G0 * 2 + p0, b = B0 * 2 + p0, dr = R1 * 2 + p1 - r, dg = G1 * 2 + p1 - g, db = B1 * 2 + p1 - b, long = dr * dr + dg * dg + db * db
    if (long) {
      const k = 256 / long
      for (let i = 0, j = 0; i < 16; i++, j += 3) { const u = ((px[j]! - r) * dr + (px[j + 1]! - g) * dg + (px[j + 2]! - b) * db) * k + 0.5; step[i] = NEAREST[u < 0 ? 0 : u > 256 ? 256 : u | 0]! }
      // the first step is written with three bits, so it must be in the lower half: otherwise the line runs the other way
      if (step[0]! > 7) { [R0, R1, G0, G1, B0, B1, p0, p1] = [R1, R0, G1, G0, B1, B0, p1, p0]; for (let i = 0; i < 16; i++) step[i] = 15 - step[i]! }
    } else step.fill(0)
    // 7 bits of mode, then red, green, blue and alpha of both ends, 7 bits each; the two last bits; the steps
    words[at] = 64 | R0 << 7 | R1 << 14 | G0 << 21 | G1 << 28
    words[at + 1] = G1 >>> 4 | B0 << 3 | B1 << 10 | 127 << 17 | 127 << 24 | p0 << 31
    words[at + 2] = p1 | step[0]! << 1 | step[1]! << 4 | step[2]! << 8 | step[3]! << 12 | step[4]! << 16 | step[5]! << 20 | step[6]! << 24 | step[7]! << 28
    words[at + 3] = step[8]! | step[9]! << 4 | step[10]! << 8 | step[11]! << 12 | step[12]! << 16 | step[13]! << 20 | step[14]! << 24 | step[15]! << 28
  }
  return out
}

/** Half the size, each point the middle of four. */
export function halve(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number) {
  const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), out = new Uint8Array(w * h * 4), right = width > 1 ? 4 : 0, below = height > 1 ? width * 4 : 0
  for (let y = 0, o = 0; y < h; y++) for (let x = 0, s = y * 2 * width * 4; x < w; x++, s += 8) for (let k = 0; k < 4; k++, o++) out[o] = (rgba[s + k]! + rgba[s + k + right]! + rgba[s + k + below]! + rgba[s + k + right + below]! + 2) >> 2
  return out
}
