// Are the stored pieces of the scenery the same, triangle for triangle, as when the game cuts by itself, and does the game use them? node tools/game/cuts-check.mjs
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { createHash } from 'node:crypto'
const srv = await createServer({ server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen()
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] }); let bad = 0
const run = async (without) => {
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', (e) => { bad++; console.log('CRASH', e.message) }); if (without) await p.route('**/*.cut', (r) => r.abort())
  await p.goto(`http://localhost:${srv.httpServer.address().port}/?nolock&dpr=1&night=5`); await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 }); await p.getByRole('button', { name: 'New game' }).click(); await p.getByRole('button', { name: 'Begin' }).click({ timeout: 8000 }).catch(() => {}); await p.waitForFunction('window.__game.playing', null, { timeout: 60000 })
  for (const at of ['bridge', 'stop', 'hill']) await p.evaluate((a) => window.__game.go(a), at)
  const r = await p.evaluate(async () => {
    const { cutting } = await import('/src/engine/chunks.ts'); let s = window.__game.camera; while (s.parent) s = s.parent; const out = []
    s.traverse((m) => { const l = m.geometry?.userData.levels; if (!m.isMesh || !l || !m.parent?.isMesh) return; const a = m.geometry.index.array, t = []; for (let i = 0; i < a.length; i += 3) { const [x, y, z] = [a[i], a[i + 1], a[i + 2]]; t.push(x <= y && x <= z ? [x, y, z] : y <= x && y <= z ? [y, z, x] : [z, x, y]) } out.push(`${m.name} ${JSON.stringify(l)} ${m.geometry.boundingBox.min.toArray()} ${m.geometry.boundingBox.max.toArray()} ${t.join(';')}`) }); return { cutting: { ...cutting }, out }
  }); await p.close(); return { ...r, sums: r.out.map((x) => createHash('sha1').update(x).digest('hex')).sort() }
}
const [a, c] = await Promise.all([run(false), run(true)]), same = a.sums.length === c.sums.length && a.sums.every((x, i) => x === c.sums[i])
const ok = !bad && same && a.cutting.here === 0 && a.cutting.stored > 0 && c.cutting.stored === 0
console.log(`${ok ? 'PASS' : 'FAIL'} stored pieces ${a.sums.length}, cut here ${c.sums.length}, ${same ? 'every triangle the same' : 'DIFFERENT'}; with the files ${JSON.stringify(a.cutting)}, without ${JSON.stringify(c.cutting)}`)
await b.close(); await srv.close(); process.exit(ok ? 0 : 1)
