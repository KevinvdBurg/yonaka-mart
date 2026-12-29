// Unzips the download somewhere else, opens it as a plain file and plays the start of it. node tools/download/check.mjs [--chrome] [folder for pictures]
// --chrome: the Chrome of this computer without any switches, instead of the one Playwright brings.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const real = process.argv.includes('--chrome'), shots = process.argv.slice(2).find((a) => !a.startsWith('--')), dir = mkdtempSync(join(tmpdir(), 'yonaka-'))
execFileSync('unzip', ['-q', join(import.meta.dirname, '../../release/yonaka-mart.zip'), '-d', dir])
const page = pathToFileURL(join(dir, 'Yonaka Mart', 'Yonaka Mart.html')).href
const b = await chromium.launchPersistentContext(join(dir, 'profile'), { viewport: { width: 1280, height: 720 }, channel: real ? 'chrome' : 'chromium', args: real ? ['--mute-audio'] : ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio'] })
const p = await b.newPage(), wrong = []; let bad = 0
p.on('pageerror', (e) => wrong.push(e.message)); p.on('console', (m) => ['error', 'info', 'warning'].includes(m.type()) && wrong.push(m.type() + ' ' + m.text().slice(0, 200))); p.on('requestfailed', (r) => wrong.push('failed ' + r.url().slice(0, 150)))
p.on('request', (r) => /^https?:/.test(r.url()) && wrong.push('asks the internet: ' + r.url()))
const say = (ok, what) => { console.log(ok ? 'PASS' : 'FAIL', what); if (!ok) bad++ }
try {
  const t = Date.now(); await p.goto(page + '?nolock'); await p.getByRole('button', { name: 'New game' }).click({ timeout: 60000 }); console.log(`     title after ${Date.now() - t} ms`)
  if (shots) await p.screenshot({ path: join(shots, 'title.jpg'), type: 'jpeg' })
  await p.getByRole('button', { name: 'Begin' }).click({ timeout: 20000 }); await p.waitForFunction('window.__game.playing && window.__game.wait', null, { timeout: 60000 }); say(true, 'a new game begins')
  console.log('     drawn with', await p.evaluate(() => (window.__game.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL')))
  for (const place of ['shop', 'street', 'bridge', 'stop', 'hill']) { await p.evaluate((q) => window.__game.go(q), place); await p.waitForTimeout(1500); say(await p.evaluate(() => window.__game.place) === place, place); if (shots) await p.screenshot({ path: join(shots, place + '.jpg'), type: 'jpeg' }) }
  await p.waitForTimeout(6000); await p.reload(); say(await p.getByRole('button', { name: /continue/i }).first().waitFor({ timeout: 60000 }).then(() => true, () => false), 'the saved game is there after opening again')
  say(!wrong.length, 'nothing missing, no errors, nothing asked of the internet'); for (const w of new Set(wrong)) console.log('    ', w)
  renameSync(join(dir, 'Yonaka Mart', 'game'), join(dir, 'gone')); await p.goto(page); await p.waitForTimeout(500); say(/Unzip/.test(await p.locator('#msg').innerText()), 'without its folder it says to unzip')
} catch (e) { say(false, e.message.split('\n')[0]); for (const w of new Set(wrong)) console.log('    ', w); if (shots) await p.screenshot({ path: join(shots, 'stuck.jpg'), type: 'jpeg' }).catch(() => {}) }
await b.close(); rmSync(dir, { recursive: true, force: true }); process.exit(bad ? 1 : 0)
