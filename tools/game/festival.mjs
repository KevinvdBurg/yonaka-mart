// The queue of the festival (night 7) on one sheet, drawn with the brush of the guests.
// Run: node tools/game/festival.mjs -> public/art/festival_queue.webp, festival_form.webp (r, g: which way the paint faces, b: how far it stands out) and src/game/pieces/festival-sheet.ts
// Drawings: tools/game/festival/people.js. Looks: captures/tmp/festival/*.png
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const src = readFileSync('tools/game/cast.mjs', 'utf8'), kit = (f) => readFileSync(`tools/game/cast/kit/${f}.js`, 'utf8')
const KIT = src.match(/const KIT = String.raw`([\s\S]*?)\n`\n/)[1].replace("const INK = '#1b1420'", "const INK = '#33202a'").replace("color = INK, o = {}) {\n    const s = curve(wob", "color = '#5b3a34', o = {}) {\n    const s = curve(wob") + kit('kit') + kit('wash') + kit('people')
const only = process.argv[2], WIDE = 2048, TALL = 2048
const run = String.raw`
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })] }
  const [full, fg] = canvas(W * S, H * S)
  function render(name) {
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, full.width, full.height); fg.setTransform(S, 0, 0, -S, CX * S, CY * S); g = fg; LAYER = name
    const seed = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7); base = rng(seed); jit = rng(seed * 13 + 1); L[name]()
    const d = fg.getImageData(0, 0, full.width, full.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1
    for (let y = 0; y < full.height; y++) for (let x = 0; x < full.width; x++) if (d[(y * full.width + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    x0 -= 2; y0 -= 2; x1 += 3; y1 += 3; const [c, x] = canvas(x1 - x0, y1 - y0); x.drawImage(full, -x0, -y0)
    wash(c, S, /_(head|collar|top)/.test(name) ? 'head' : 'front'); return { name, c, ux: x0 / S - CX, uy: CY - y0 / S, uw: c.width / S, uh: c.height / S }
  }
  const items = Object.keys(L).filter((n) => !ONLY || n.startsWith(ONLY)).map(render)
  // the largest scale at which all of them fit on the sheet
  function pack(k) {
    const PAD = 6, B = 2, sky = new Array(WIDE / B).fill(0), at = []
    for (const it of [...items].sort((a, b) => b.uh - a.uh || b.uw - a.uw)) {
      const w = Math.ceil(it.uw * k), h = Math.ceil(it.uh * k), cols = Math.ceil((w + PAD) / B); let best = null
      for (let i = 0; i + cols <= sky.length; i++) { let y = 0; for (let q = i; q < i + cols; q++) { if (sky[q] > y) y = sky[q]; if (best && y >= best.y) break } if (y + h + PAD <= TALL && (!best || y < best.y)) best = { i, y } }
      if (!best) return null
      for (let q = best.i; q < best.i + cols; q++) sky[q] = best.y + h + PAD
      at.push([it, best.i * B + PAD / 2, best.y + PAD / 2, w, h])
    }
    return at
  }
  let k = S * 1.0, at; while (!(at = pack(k))) k *= .99
  const [sheet, X] = canvas(WIDE, TALL); X.imageSmoothingQuality = 'high'
  const Q = 4, [form, F] = canvas(WIDE / Q, TALL / Q); F.fillStyle = 'rgb(128,128,0)'; F.fillRect(0, 0, form.width, form.height)
  const boxes = {}
  for (const [it, x, y, w, h] of at) {
    X.drawImage(it.c, x, y, w, h); boxes[it.name] = [x, y, w, h, +it.ux.toFixed(1), +it.uy.toFixed(1), +it.uw.toFixed(1), +it.uh.toFixed(1)]
    // form: distance to the edge makes the round of the whole, the paint itself the small folds
    const fw = Math.ceil(w / Q) + 1, fh = Math.ceil(h / Q) + 1, M = 6, gw = fw + M * 2, gh = fh + M * 2, [, y1] = canvas(gw, gh); y1.drawImage(it.c, M, M, w / Q, h / Q)
    const px = y1.getImageData(0, 0, gw, gh).data, a = new Float32Array(gw * gh), lum = new Float32Array(gw * gh); for (let i = 0; i < a.length; i++) { a[i] = px[i * 4 + 3] > 110 ? 1e6 : 0; lum[i] = px[i * 4 + 3] ? (px[i * 4] * .3 + px[i * 4 + 1] * .6 + px[i * 4 + 2] * .1) / 255 : .4 }
    const relax = (i, j, dx, dy, l) => { const p = i + dx, q = j + dy, v = p < 0 || q < 0 || p >= gw || q >= gh ? 0 : a[q * gw + p]; if (v + l < a[j * gw + i]) a[j * gw + i] = v + l }
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { relax(i, j, -1, 0, 1); relax(i, j, 0, -1, 1); relax(i, j, -1, -1, 1.414); relax(i, j, 1, -1, 1.414) }
    for (let j = gh - 1; j >= 0; j--) for (let i = gw - 1; i >= 0; i--) { relax(i, j, 1, 0, 1); relax(i, j, 0, 1, 1); relax(i, j, 1, 1, 1.414); relax(i, j, -1, 1, 1.414) }
    const u = Q / k, blur = (v, b) => { let A = v; for (let n = 0; n < 2; n++) for (const [sx, sy] of [[1, 0], [0, 1]]) { const o = new Float32Array(A.length); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { let s = 0; for (let q = -b; q <= b; q++) s += A[Math.max(0, Math.min(gh - 1, j + q * sy)) * gw + Math.max(0, Math.min(gw - 1, i + q * sx))]; o[j * gw + i] = s / (2 * b + 1) } A = o } return A }
    const cap = /_(arm|collar)/.test(it.name) ? 40 : 105, round = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { const t = 1 - Math.min(1, a[i] * u / cap); round[i] = cap * Math.sqrt(1 - t * t) }
    const big = blur(round, 3), fine = blur(lum, 1), wide = blur(lum, 5), z = new Float32Array(a.length); for (let i = 0; i < z.length; i++) z[i] = big[i] * .85 + (fine[i] - wide[i]) * 14
    const img = F.createImageData(fw, fh)
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) { const p = (j + M) * gw + i + M, nx = -(z[p + 1] - z[p - 1]) / 2 / u, ny = (z[p + gw] - z[p - gw]) / 2 / u, d = Math.hypot(nx, ny, 1), o = (j * fw + i) * 4; img.data[o] = 128 + 127 * nx / d; img.data[o + 1] = 128 + 127 * ny / d; img.data[o + 2] = Math.min(255, big[p] / 105 * 255); img.data[o + 3] = 255 }
    F.putImageData(img, Math.round(x / Q), Math.round(y / Q))
  }
  const looks = {}; for (const who of [...new Set(items.map((i) => i.name.split('_').slice(0, 2).join('_')))]) { const [c, x] = canvas(620, 1200); x.fillStyle = '#6f7a80'; x.fillRect(0, 0, 620, 1200); x.imageSmoothingQuality = 'high'; for (const p of ['body', 'collar', 'arm', 'top', 'head']) { const list = p === 'arm' && who.endsWith('F') ? p : p, it = items.find((i) => i.name === who + '_' + list); if (it) x.drawImage(it.c, 310 + it.ux, 1160 - it.uy, it.uw, it.uh) } const t = items.find((i) => i.name === who + '_top'); if (t) x.drawImage(t.c, 310 + t.ux, 1160 - t.uy, t.uw, t.uh); looks[who] = c.toDataURL('image/png') }
  return { k, boxes, looks, sheet: sheet.toDataURL('image/webp', .9), form: form.toDataURL('image/webp', .97) }
`
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio', '--disable-crashpad-for-testing'] }), page = await browser.newPage(); page.on('console', (m) => console.log('page:', m.text()))
const out = await page.evaluate(`(() => { const L = {}, WIDE = ${WIDE}, TALL = ${TALL}, ONLY = ${JSON.stringify(only ?? '')};\n${KIT.replace(/^\s*const L = \{\}.*$/m, '')}\n{\n${readFileSync('tools/game/festival/people.js', 'utf8')}\n}\n${run} })()`)
await browser.close()
const data = (u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'); mkdirSync('captures/tmp/festival', { recursive: true })
for (const [n, u] of Object.entries(out.looks)) writeFileSync(`captures/tmp/festival/${n}.png`, data(u))
if (only) { console.log('looks only', Object.keys(out.looks).join(' ')); process.exit() }
const a = data(out.sheet), b = data(out.form); writeFileSync('public/art/festival_queue.webp', a); writeFileSync('public/art/festival_form.webp', b)
writeFileSync('src/game/pieces/festival-sheet.ts', `// Written by tools/game/festival.mjs. Do not edit by hand.\n/** Every part: box on the sheet in pixels from its top left (x, y, w, h), and the same box as drawn: left, top (up is positive, 0 is the road), width, height, 700 to the metre. */\nexport const size = [${WIDE}, ${TALL}] as const\nexport const parts: Record<string, readonly [number, number, number, number, number, number, number, number]> = {\n${Object.entries(out.boxes).map(([n, v]) => `  ${n}: [${v.join(', ')}],`).join('\n')}\n}\n`)
console.log(`${Object.keys(out.boxes).length} parts, ${out.k.toFixed(3)} texels per unit, ${(a.length / 1e6).toFixed(2)} + ${(b.length / 1e6).toFixed(2)} MB`)
