// Does the talk box keep one size, in any window and at any letter size? Every line of the story, in a big window, a laptop, and a phone upright and sideways.
// node tools/game/box-check.mjs [folder for pictures]     Exit 1 when a line changes the height, lies under the ▼, leaves the window, when the name covers it, or when words are lost.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true })
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const readings = (t) => { const m = t.match(/\[[^\]?]+\?([^\]:]*)(?::([^\]]*))?\]/); return m ? [m[1], m[2] ?? ''].flatMap((x) => readings(t.replace(m[0], x))) : [t] }
const lines = [...new Set(Object.values(book.blocks).flat().filter((b) => ['say', 'want'].includes(b.t)).flatMap((b) => readings(b.text).map((t) => b.who + '|' + t.replace(/\s+/g, ' ').trim())))].map((x) => x.split('|')).filter((x) => x[1])
const vite = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false, open: false }, logLevel: 'error' }); await vite.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio', '--disable-crashpad-for-testing'] }); let bad = 0
await Promise.all([[1440, 900], [960, 600], [390, 844], [844, 390]].map(async ([width, height]) => { for (const size of [1, 1.25, 1.5, 1.75, 2]) {
  const p = await browser.newPage({ viewport: { width, height } }); await p.goto(vite.resolvedUrls.local[0] + 'tools/game/pages/ui/?' + size); await p.waitForFunction(() => window.ui); await p.evaluate(() => document.fonts.ready)
  const r = await p.evaluate(async (lines) => {
    const press = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' })), tall = () => { const h = Math.round(box.getBoundingClientRect().height); heights[h] = (heights[h] ?? 0) + 1 }; ui.visible(true); var box = document.querySelector('.ym .speech'), heights = {}, marks = [], lost = [], outside = []; let presses = 0
    for (const [who, text] of lines) {
      let over = false; void ui.say(who, text).then(() => (over = true)); const heard = []
      for (let i = 0; i < 20 && !over; i++) {
        tall(); press() // before the first letter it is as high as with all of them
        const b = box.getBoundingClientRect(), w = box.querySelector('p'), m = box.querySelector('.next').getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(w); const rects = [...range.getClientRects()]
        tall(); heard.push(w.textContent); presses++
        if (rects.some((q) => q.right > m.left + 1 && q.left < m.right && q.bottom - 5 > m.top && q.top + 5 < m.bottom)) marks.push(text.slice(0, 30))
        if (b.left < 0 || b.right > innerWidth || b.bottom > innerHeight || (box.querySelector('.strip')?.getBoundingClientRect().bottom ?? 0) > (rects[0]?.top ?? 0) + 6 || rects.some((q) => q.right > b.right || q.left < b.left || q.bottom > b.bottom + 1)) outside.push(text.slice(0, 30))
        press(); await Promise.resolve(); await Promise.resolve()
      }
      if (heard.join('').replace(/\s/g, '') !== text.replace(/\s/g, '')) lost.push(text.slice(0, 30)); ui.clear()
    }
    return { heights, marks, lost, outside, presses }
  }, lines)
  const n = Object.keys(r.heights), ok = n.length === 1 && !r.marks.length && !r.lost.length && !r.outside.length; if (!ok) bad++
  console.log(ok ? 'ok  ' : 'FAIL', `${width}x${height} ${size * 100}%: ${n.join(' and ')} px, ${Math.round((n[0] / height) * 100)}% of the height, ${lines.length} lines in ${r.presses} boxes`, ok ? '' : JSON.stringify([r.heights, r.marks.slice(0, 2), r.lost.slice(0, 2), r.outside.slice(0, 2)]))
  if (out) { await p.evaluate(() => { void ui.say('office', 'My daughter rang. We talked for nine minutes. I didn\'t know I had nine minutes in me.'); dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' })) }); await p.screenshot({ path: `${out}/box-${width}-${size * 100}.jpg`, type: 'jpeg' }) }
  await p.close()
} }))
await browser.close(); await vite.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0)
