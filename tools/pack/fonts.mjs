// The lettering the game shows, cut down to the characters it uses. The whole fonts hold every kanji there is: 15 MB.
// node tools/pack/fonts.mjs          writes assets/fonts/web/*.woff2
// node tools/pack/fonts.mjs --check  only looks whether they still have every character
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import subsetFont from 'subset-font'

const out = 'assets/fonts/web/', list = out + 'characters.txt'
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('')
const texts = readdirSync('src', { recursive: true }).filter((f) => /\.(ts|night|css|svg)$/.test(f)).map((f) => readFileSync('src/' + f, 'utf8'))
// Latin, its accents, punctuation and all kana are always there; kanji and the rest only if they are written somewhere
const chars = [...new Set(range(0x20, 0x7e) + range(0xa0, 0xff) + range(0x2010, 0x2026) + range(0x3000, 0x3002) + range(0x3041, 0x30ff) + texts.join(''))].filter((c) => c >= ' ').sort().join('')

if (process.argv.includes('--check')) {
  const have = new Set(existsSync(list) ? readFileSync(list, 'utf8') : ''), missing = [...chars].filter((c) => !have.has(c)).join('')
  if (missing) { console.error(`FAIL the fonts lack: ${missing}\nRun: npm run pack`); process.exit(1) }
  console.log(`PASS fonts hold all ${[...chars].length} characters`)
} else {
  for (const f of ['YujiBoku-Regular', 'YuseiMagic-Regular', 'ZenMaruGothic-Bold']) {
    const font = await subsetFont(readFileSync(`assets/fonts/${f}.ttf`), chars, { targetFormat: 'woff2' })
    writeFileSync(`${out}${f}.woff2`, font); console.log(f, (font.length / 1e3).toFixed(0) + ' kB')
  }
  writeFileSync(list, chars)
}
