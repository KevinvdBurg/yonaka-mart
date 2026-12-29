// npm run download   Makes the game people can unzip and double-click, without a server: release/yonaka-mart.zip
import { build } from 'vite'
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'

const root = join(import.meta.dirname, '../..'), out = join(root, 'release'), box = join(out, 'Yonaka Mart'), game = join(box, 'game'), here = import.meta.dirname
rmSync(out, { recursive: true, force: true }); mkdirSync(game, { recursive: true })

/** Workers go inside the script, and each begins with worker.ts. */
const inside = { name: 'workers-inside', enforce: 'pre', transform(code) {
  let n = 0, top = ''
  const s = code.replace(/new Worker\(new URL\('([^']+)', import\.meta\.url\), \{ type: 'module' \}\)/g, (_, at) => { top += `import Inside${n} from '${at}?worker&inline'\n`; return `new Inside${n++}()` })
  return n ? { code: top + s, map: null } : undefined
} }
const asks = { name: 'workers-ask', enforce: 'pre', transform(code, id) { return /worker\.ts/.test(id) && !id.includes('/tools/download/') ? { code: `import '${here}/worker.ts'\n${code}`, map: null } : undefined } }

const made = await build({
  root, configFile: false, logLevel: 'warn', plugins: [inside], publicDir: false,
  worker: { format: 'iife', plugins: () => [asks] },
  build: { write: false, assetsInlineLimit: 1e9, cssCodeSplit: false, chunkSizeWarningLimit: 1e6, modulePreload: false,
    rolldownOptions: { input: join(here, 'main.ts'), output: { format: 'iife', codeSplitting: false, entryFileNames: 'yonaka.js', assetFileNames: 'yonaka[extname]' } } },
})
for (const f of [made].flat()[0].output) writeFileSync(join(game, f.fileName), f.type === 'chunk' ? f.code : f.source)

const pub = join(root, 'public'), all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') ? [] : e.isDirectory() ? all(join(d, e.name)) : [join(d, e.name)])
for (const f of all(pub)) { const name = f.slice(pub.length + 1).replaceAll('\\', '/'), to = join(game, 'files', name + '.js'); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, `__file(${JSON.stringify(name)},"${readFileSync(f).toString('base64')}")`) }

const html = readFileSync(join(root, 'index.html'), 'utf8'), tag = /<script type="module".*?<\/script>/
if (!tag.test(html)) throw Error('index.html has another script tag now')
const lost = `document.getElementById('msg').textContent='The folder “game” is missing. Unzip the whole download first, then open this page again.'`
writeFileSync(join(box, 'Yonaka Mart.html'), html.replace('</head>', '<link rel="stylesheet" href="game/yonaka.css">\n</head>').replace(tag, () => `<script src="game/yonaka.js" onerror="${lost}"></script>`))
cpSync(join(here, 'READ ME.txt'), join(box, 'READ ME.txt'))
const papers = join(box, 'licences'); mkdirSync(papers); for (const f of ['LICENSE', 'LICENSE-ART.md', 'CREDITS.md']) cpSync(join(root, f), join(papers, f))
for (const f of readdirSync(join(root, 'assets/fonts')).filter((f) => f.startsWith('OFL'))) cpSync(join(root, 'assets/fonts', f), join(papers, f))
cpSync(join(root, 'node_modules/three/LICENSE'), join(papers, 'three.js.txt'))

execFileSync('zip', ['-qr', '-9', 'yonaka-mart.zip', 'Yonaka Mart'], { cwd: out })
console.log(`release/yonaka-mart.zip, ${Math.round(statSync(join(out, 'yonaka-mart.zip')).size / 1e6)} MB`)
