// How big the model files are, for the loading bar. node tools/pack/sizes.mjs [--check]
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
const dir = 'public/models/', out = 'src/engine/sizes.json'
const now = JSON.stringify(Object.fromEntries(readdirSync(dir).filter((f) => /\.(glb|cut)$|_(cool|warm)(\.small)?\.webp$/.test(f)).sort().map((f) => [f, statSync(dir + f).size])), null, 1) + '\n'
if (!process.argv.includes('--check')) writeFileSync(out, now)
else if (existsSync(out) && readFileSync(out, 'utf8') === now) console.log('PASS model sizes')
else { console.error('FAIL a model changed since its size was noted\nRun: npm run pack'); process.exit(1) }
