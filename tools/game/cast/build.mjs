// Builds the cast like ../cast.mjs does, with the same brush, but knows the extra layers of the acting:
//   handL, handL_point ...   another hand on the same arm      propL, propR_x   something held, behind the fingers
//   propRb                   something behind the arm          turned           the back of somebody who turns round
//   backShut, backOpen       the mouth in the hair             eyesDown         looking at the floor
// Whatever follows "_" is a variant: hidden until an act asks for it (src/game/cast/rigs.ts).
// The brush itself (coloured lines, soft light, cloth) is in kit/kit.js; kit/form.js works out which way the paint faces, for the light in the game.
// Run: node tools/game/cast/build.mjs noppera kasa ...   Small props for everybody: node tools/game/cast/build.mjs extra
// To try something first: SRC=<folder with copies of the drawings> OUT=<folder> node ...
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
const SRC = process.env.SRC ?? 'tools/game/cast', OUT = process.env.OUT ?? 'public/art/cast', LOOK = process.env.LOOK ?? 'captures/tmp/cast'
const src = readFileSync('tools/game/cast.mjs', 'utf8'), part = (n) => src.match(new RegExp('const ' + n + ' = String.raw`([\\s\\S]*?)\\n`\\n'))[1]
const WARM = readFileSync(`${SRC}/kit/kit.js`, 'utf8') + readFileSync(`${SRC}/kit/form.js`, 'utf8') + readFileSync(`${SRC}/kit/wash.js`, 'utf8') + readFileSync(`${SRC}/kit/people.js`, 'utf8')
const KIT = part('KIT').replace("const INK = '#1b1420'", "const INK = '#33202a'").replace('color = INK, o = {}) {\n    const s = curve(wob', "color = /^(eyes|mouth|brow|pupils|back[SO])/.test(LAYER) ? INK : '#5b3a34', o = {}) {\n    const s = curve(wob") + WARM, PACK = part('PACK')
const BASE = ['tail', 'back', 'legs', 'body', 'propLb', 'armL', 'propL', 'handL', 'propRb', 'armR', 'propR', 'handR', 'head', 'turned', 'eyesOpen', 'eyesDown', 'eyesClosed', 'mouthShut', 'mouthOpen', 'mouth', 'backShut', 'backOpen', 'front', 'held']
const HIDDEN = ['eyesDown', 'turned', 'backOpen']
// The back of somebody (`turned` with `body_back`) is only seen when they walk away: it gets a sheet of its own, kept at half the size. The numbers in the .json stay those of the whole size, the game reads them as parts of the sheet.
const BACKS = "L.body_back && /^(turned|body_back)$/.test(it.name) ? 1 : 0"
const pack = PACK.replace('ORDER.filter((n) => L[n])', 'ORDER.flatMap((b) => Object.keys(L).filter((n) => n.split("_")[0] === b).sort())')
  .replace("n !== 'mouthOpen')", "n !== 'mouthOpen' && !HIDDEN.includes(n) && !n.includes('_'))").replace("n !== 'mouthShut')", "n !== 'mouthShut' && !HIDDEN.includes(n) && !n.includes('_'))")
  .replace('for (const it of [...items].sort((a, b) =>', `const rear = (it) => ${BACKS}; let behind = 0, half = 99\n    for (const it of [...items].sort((a, b) => rear(a) - rear(b) ||`).replace('let best = null\n', 'let best = null\n      if (rear(it) && half === 99) behind = half = sheets.length\n').replace('let s = 0; s <= sheets.length', 'let s = behind; s <= sheets.length')
  .replace("return { url: c.toDataURL('image/webp', 0.86)", "let kept = c; if (s >= half) { kept = document.createElement('canvas'); kept.width = c.width / 2; kept.height = c.height / 2; const x = kept.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, kept.width, kept.height) }\n      return { url: kept.toDataURL('image/webp', s >= half ? 0.78 : 0.86)")
  .replace('L[name]()', 'LAYER = name; L[name](); FINISH(name)').replace('return { name, variant, c,', 'wash(c, S, name); return { name, variant, c,').replace('return { atlases, layers,', 'return { relief: reliefs(items, S), forms: forms(items, atlases.map((a) => [a.w, a.h]), S, open, CX, CY, W, H), atlases, layers,').replace('const k = 0.62', 'const k = 1')
const all = readdirSync(SRC).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)), ids = process.argv.slice(2).length ? process.argv.slice(2) : all
mkdirSync(LOOK, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] }), data = (u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')
for (const id of ids) {
  const extra = id === 'extra', dir = extra ? `${OUT}/extra` : OUT; mkdirSync(dir, { recursive: true })
  const page = await browser.newPage(); page.on('console', (m) => console.log(id, 'page:', m.text()))
  const order = extra ? 'Object.keys(L)' : ''
  const out = await page.evaluate(`(() => { const ORDER = ${JSON.stringify(BASE)}, HIDDEN = ${JSON.stringify(HIDDEN)};\n${KIT}\n{\n${readFileSync(extra ? `${SRC}/extra/props.js` : `${SRC}/${id}.js`, 'utf8')}\n}\n${extra ? pack.replace(/ORDER\.flatMap\(.*?\.sort\(\)\)/, order) : pack} })()`)
  await page.close()
  for (const f of readdirSync(dir)) if (new RegExp(`^${id}(-\\d+n?\\.webp|\\.json)$`).test(f)) rmSync(`${dir}/${f}`)
  let total = 0
  const atlases = out.atlases.map((a, i) => { const b = data(a.url), file = `${id}-${i}.webp`; total += b.length; writeFileSync(`${dir}/${file}`, b); const form = `${id}-${i}n.webp`; writeFileSync(`${dir}/${form}`, data(out.forms[i])); return { file, form, w: a.w, h: a.h } })
  writeFileSync(`${dir}/${id}.json`, JSON.stringify({ unitsPerMetre: 700, texelsPerUnit: 1.3, rig: out.rig, order: out.order, atlases, layers: out.layers, relief: out.relief }))
  for (const [k, u] of Object.entries(out.previews)) writeFileSync(`${LOOK}/${id}-${k}.png`, data(u))
  console.log(id, out.order.join(' '), (total / 1e6).toFixed(2), 'MB', atlases.length, 'sheets')
}
await browser.close()
