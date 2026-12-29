// Small versions of the pictures the title needs, so it opens before the large ones are in. Needs cwebp. node tools/pack/small.mjs [--check]
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
const dir = 'public/models/', notes = 'tools/pack/small.json', check = process.argv.includes('--check'), was = existsSync(notes) ? JSON.parse(readFileSync(notes)) : {}, now = {}
/** Half as wide, and packed with a little loss; the real ones have none. */
const HOW = '2/q88', of = (f) => f.replace('.webp', '.small.webp'); let old = 0, made = 0, bytes = 0
const width = (b) => { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? b.readUIntLE(24, 3) + 1 : k === 'VP8L' ? (b.readUInt32LE(21) & 0x3fff) + 1 : b.readUInt16LE(26) & 0x3fff }
for (const f of readdirSync(dir).filter((f) => /^(exterior|game_(shop|room|rooms|lanes|stairs))_.*_(cool|warm)\.webp$/.test(f)).sort()) {
  const b = readFileSync(dir + f), sum = createHash('sha1').update(b).digest('hex').slice(0, 12) + '/' + HOW; now[f] = sum
  if (was[f] !== sum || !existsSync(dir + of(f))) { if (check) { old++; console.error('FAIL no fresh small version of ' + f); continue } execFileSync('cwebp', ['-quiet', '-q', '88', '-m', '6', '-resize', String(Math.max(256, width(b) / 2)), '0', dir + f, '-o', dir + of(f)]); made++ }
  bytes += readFileSync(dir + of(f)).length
}
if (old) { console.error('Run: npm run pack'); process.exit(1) }
if (!check) { for (const f of Object.keys(was)) if (!now[f]) rmSync(dir + of(f), { force: true }); writeFileSync(notes, JSON.stringify(now, null, 1) + '\n') }
console.log(check ? 'PASS small pictures' : `small pictures ${(bytes / 1e6).toFixed(1)} MB, ${made} made`)
