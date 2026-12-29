// The last hand over every drawing: a wide, dry brush that gathers small strokes into a few quiet tones and leaves the edges where they are,
// the same brush the walls and shelves of the shop went through (a Kuwahara filter: every point takes the calmest of the four corners round it).
// Eyes and mouths are left alone, faces and hands get a small brush, cloth a wide one. Alpha is never touched.
const BRUSH = (name) => (/^(eyes|pupils|brow|mouth|whistle|back(Shut|Open)|shadow)/.test(name) ? 0 : /^(head|turned|ear)/.test(name) ? 1.7 : /^(hand|prop|held|fanArm|fanThumb)/.test(name) ? 1.7 : /^(front|hat|leaf)/.test(name) ? 2.4 : 3.6)
function wash(c, S, name) {
  const R = Math.round(BRUSH(name) * S); if (R < 1) return c
  const w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true }), img = x.getImageData(0, 0, w, h), d = img.data, W1 = w + 1
  // sums over everything above and to the left: colour, light squared, all weighed by how much paint there is
  const T = [0, 1, 2, 3, 4, 5].map(() => new Float64Array(W1 * (h + 1)))
  for (let j = 0; j < h; j++) { const row = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, a = d[k + 3] / 255, r = d[k], g = d[k + 1], b = d[k + 2], l = r * .3 + g * .59 + b * .11, v = [a, r * a, g * a, b * a, l * a, l * l * a], q = (j + 1) * W1 + i + 1; for (let t = 0; t < 6; t++) { row[t] += v[t]; T[t][q] = T[t][q - W1] + row[t] } } }
  const s = (t, x0, y0, x1, y1) => T[t][y1 * W1 + x1] - T[t][y0 * W1 + x1] - T[t][y1 * W1 + x0] + T[t][y0 * W1 + x0]
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4; if (!d[k + 3]) continue
    let r = 0, g = 0, b = 0, sum = 0
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? i : i - R), x1 = Math.min(w, (q & 1 ? i + R : i) + 1), y0 = Math.max(0, q & 2 ? j : j - R), y1 = Math.min(h, (q & 2 ? j + R : j) + 1), a = s(0, x0, y0, x1, y1); if (a < .01) continue
      const m = s(4, x0, y0, x1, y1) / a, v = Math.max(0, s(5, x0, y0, x1, y1) / a - m * m), u = 1 / (1 + v * v * .02 + v * .3)
      r += s(1, x0, y0, x1, y1) / a * u; g += s(2, x0, y0, x1, y1) / a * u; b += s(3, x0, y0, x1, y1) / a * u; sum += u
    }
    if (sum) { d[k] = r / sum; d[k + 1] = g / sum; d[k + 2] = b / sum }
  }
  x.putImageData(img, 0, 0); return c
}
