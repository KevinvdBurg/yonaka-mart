// Plays the real game in a headless browser through keyboard and mouse only.
// node tools/game/play-game.mjs [--night 1] [--nights 1] [--backend webgl] [--shots dir] [--minutes 8] [--save] [--bag needle_kit,scarf]
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync } from 'node:fs'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }
const first = Number(arg('night', 1)), nights = Number(arg('nights', 1)), backend = arg('backend', ''), skip = arg('skip', ''), until = arg('until', ''), dir = arg('shots', 'captures/tmp/game'), limit = Number(arg('minutes', 8)) * 60e3
mkdirSync(dir, { recursive: true })
const srv = await createServer({ server: { port: 0, watch: null }, logLevel: 'error' }); await srv.listen(); const base = `http://localhost:${srv.httpServer.address().port}/`
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } })
const errors = new Map(), log = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s ${s}`), t0 = Date.now()
const bad = (t) => { if (!/favicon|deprecated|404/.test(t)) errors.set(t.slice(0, 300), (errors.get(t.slice(0, 300)) ?? 0) + 1) }
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && bad(m.text().split('\n')[0])); p.on('pageerror', (e) => bad('CRASH ' + e.message + (e.stack ?? '').split('\n').slice(1, 3).join(' ')))
if (process.argv.includes('--fast')) await p.addInitScript(() => { localStorage.setItem('yonaka.settings', JSON.stringify({ textSpeed: 'instant', singlePress: true, quality: 'low' })); localStorage.setItem('yonaka-tries', JSON.stringify(Object.fromEntries('oden rice coffee tea micro paint broth windows lanterns floor kettle'.split(' ').map((k) => [k, 9])))) })
await p.goto(base + `?night=${first}${backend ? '&backend=' + backend : ''}${skip ? '&skip=' + skip : ''}`)
const G = () => p.evaluate(() => { const g = window.__game; return g && { w: g.wait, place: g.place, focus: g.focus, busy: g.busy, playing: g.playing, modal: g.modal, pose: g.pose, hots: g.playing ? g.hots() : [], actors: g.actors(), accepts: g.accepts(), bag: g.state?.bag, held: g.state?.held, night: g.state?.night, phase: g.state?.phase, statues: g.state?.statues, failed: window.__failed, prompt: document.querySelector('.prompt')?.textContent, page: document.querySelector('.shade:not([hidden])')?.innerText?.slice(0, 80) } })
let shots = 0; const shot = async (n) => { const f = `${dir}/${String(shots++).padStart(3, '0')}-${n}.png`; await p.screenshot({ path: f }); return f }
const rest = (ms) => p.waitForTimeout(ms), key = async (k, ms = 40) => { await p.keyboard.down(k); await rest(ms); await p.keyboard.up(k) }
/** Turn with the mouse until something is in the middle of the picture. */
async function face(x, y, z) {
  for (let i = 0; i < 14; i++) {
    const s = await p.evaluate(() => { const c = window.__game.camera; return [c.position.x, c.position.y, c.position.z, c.rotation.y, c.rotation.x] })
    let dy = Math.atan2(-(x - s[0]), -(z - s[2])) - s[3]; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const dp = Math.atan2(y - s[1], Math.hypot(x - s[0], z - s[2])) - s[4]
    if (Math.abs(dy) < 0.03 && Math.abs(dp) < 0.04) return true
    const mx = Math.max(-180, Math.min(180, -dy / 0.0021)), my = Math.max(-180, Math.min(180, -dp / 0.0021)); cx += mx; cy += my; await p.mouse.move(cx, cy); await rest(25)
  }
}
let cx = 640, cy = 360
/** Walk there with W, turning around furniture by trying a side step when stuck. */
async function walk(x, z, near = 1.6, y = 1.2) {
  let last = [99, 99], stuck = 0
  for (let i = 0; i < 70; i++) {
    const [px, pz] = (await G()).pose; if (Math.hypot(x - px, z - pz) < near) return true
    let tx = x, tz = z; const s = await G()
    if (s.place === 'shop') { const back = pz < -1.9, wantBack = z < -1.9; if (back !== wantBack && !(Math.abs(z + 1.6) < 0.5)) { tx = -2.85; tz = Math.abs(px + 2.85) > 0.35 ? (back ? -2.45 : -0.6) : back ? -0.6 : -2.45 } else if (!back && pz < 0.6 && z > 1.8 && Math.abs(px) > 0.9) { tx = 0; tz = -0.1 } else if (s.place === 'shop' && !back && pz > 1.8 && z < 0.8 && Math.abs(px) > 0.9) { tx = 0; tz = 2.3 } else if (!back && pz > 0.5 && z < 0.8 && Math.abs(x) > 0.9 && Math.abs(px) <= 0.9) { tx = 0; tz = 0.1 } } // down the middle first, then round the end of the shelves
    await face(tx, 1.4, tz); await key('KeyW', Math.min(420, 130 + Math.hypot(tx - px, tz - pz) * 150))
    if (Math.hypot(px - last[0], pz - last[1]) < 0.04 && ++stuck > 1) { await key(stuck % 4 < 2 ? 'KeyA' : 'KeyD', 380); if (stuck > 12) return false } last = [px, pz]
  }
  return false
}
async function use(id) { const s = await G(), h = s.hots.find((h) => h[0] === id); if (!h) return false; await walk(h[1], h[3], id.startsWith('exit') ? 1.7 : 1.55); await face(h[1], h[2], h[3]); await rest(120); let f = (await G()).focus; for (const k of ['KeyD', 'KeyA', 'KeyA']) { if (f === id || !/^(take|spot):/.test(id)) break; await p.keyboard.down(k); await rest(260); await p.keyboard.up(k); await face(h[1], h[2], h[3]); await rest(120); f = (await G()).focus } /* something stands in front of it: one step aside, as anybody would */ if (f !== id) return false; await key('KeyE'); return true }
/** The door in the fog on night 3, when one has said to walk round it: past its left end to the other side. */
async function round(x, z) { const [, pz] = (await G()).pose, to = pz < z ? z + 1.1 : z - 1.1; await walk(x - 1.5, pz, 0.35); await walk(x - 1.5, to, 0.35); await walk(x - 0.2, to, 0.45) }
async function handwork(still) { if (still) { for (let i = 0; i < 40 && (await G()).busy; i++) { await p.mouse.down(); await rest(i ? 90 : 900); await p.mouse.up(); await rest(160) } return } for (let i = 0; i < 90 && (await G()).busy; i++) { const a = i * 0.7; cx = 640 + Math.cos(a) * 170; cy = 360 + Math.sin(a) * 110; await p.mouse.move(cx, cy); await p.mouse.down(); await rest(i % 3 ? 90 : 420); await p.mouse.up(); await rest(110) } }
/** Night 2: whose umbrella? Looked at in the picture only: something pale on the bamboo with a row of small dark dents in it. */
async function marks() {
  const png = (await p.screenshot()).toString('base64')
  return p.evaluate(async (png) => {
    const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0)
    const X = Math.round(img.width / 2 - img.height * 0.11), Y = Math.round(img.height * 0.4), W = Math.round(img.height * 0.22), H = Math.round(img.height * 0.42), d = x.getImageData(X, Y, W, H).data, lum = (i) => 0.3 * d[i * 4] + 0.6 * d[i * 4 + 1] + 0.1 * d[i * 4 + 2], pale = (i) => lum(i) > 190 && d[i * 4 + 2] > 110
    // the largest pale patch: letters and tiles behind it are others
    const left = new Set(); for (let i = 0; i < W * H; i++) if (pale(i)) left.add(i)
    let best = []; while (left.size) { const todo = [left.values().next().value], got = []; left.delete(todo[0]); while (todo.length) { const i = todo.pop(); got.push(i); for (const j of [i - 1, i + 1, i - W, i + W]) if (left.delete(j)) todo.push(j) } if (got.length > best.length) best = got }
    const n = best.length, row = Array.from({ length: H }, () => [W, -1]); let sum = 0; for (const i of best) { const q = i % W, r = row[(i - q) / W]; sum += q; r[0] = Math.min(r[0], q); r[1] = Math.max(r[1], q) }
    // dents: dark specks with pale to the left and to the right of them, counted as separate patches
    const dark = new Set(); for (let y = 0; y < H; y++) for (let q = row[y][0] + 1; q < row[y][1]; q++) if (lum(y * W + q) < 150) dark.add(y * W + q)
    let dents = 0; while (dark.size) { const todo = [dark.values().next().value]; dark.delete(todo[0]); let size = 0; while (todo.length) { const i = todo.pop(); size++; for (const j of [i - 1, i + 1, i - W, i + W]) if (dark.delete(j)) todo.push(j) } if (size > 5 && size < 200) dents++ }
    return { pale: n, side: n ? (sum / n - W / 2) / W : 0, dents }
  }, png)
}
let guesses = 0
async function whose() {
  if (guesses++ < Number(arg('answer', 0))) { await rest(900); await snap('handle-guess' + guesses); await key('KeyE'); return rest(900) } // --answer 1: a wrong pick first
  for (let k = 0; k < 6; k++) { for (let q = 0; q < 4; q++) { await rest(650); { const g = await G(); if (g.modal || !g.busy || g.w.k !== 'ask') { log('no longer looking: ' + JSON.stringify([g.modal, g.busy, g.w, g.page, g.prompt])); await snap('handle-gone'); return } } const m = await marks(); log(`handle ${k % 3 + 1}, turned ${q}: ${JSON.stringify(m)}`); if (m.pale > 300 && m.dents >= 4) { await snap('handle-his'); await key('KeyE'); return rest(900) } await key('KeyD') } await key('ArrowRight') }
  log('no bite mark seen on any handle'); await snap('handle-none'); await key('KeyE')
}
/** Night 5: a cracker in one piece. Each is turned over once, then one is taken, or they go back in the tin. --answer 1..4 takes that one. */
async function fromTin() {
  await rest(700); const n = Number(arg('answer', 0)) || 1 + Math.floor(Math.random() * 5), t = Date.now()
  for (let i = 1; i <= Math.min(4, n); i++) { await snap('cracker' + i); await key('KeyD'); await rest(600); await snap('cracker' + i + '-back'); if (i === n) break; await key('ArrowRight'); await rest(500) }
  await key(n > 4 ? 'Escape' : 'KeyE'); await rest(700); log(`the tin: ${n > 4 ? 'put back' : 'took number ' + n}, ${((Date.now() - t) / 1000).toFixed(1)} s`)
}
const stations = { oden: ['oden_daikon', 'oden_egg', 'oden_konnyaku', 'oden_chikuwa', 'oden_mochi', 'oden_kombu'], rice: ['onigiri_salmon', 'onigiri_plum', 'onigiri_plain'], coffee: ['coffee_cup'], tea: ['tea_cup'], micro: ['bento_hot'], hot: ['nikuman'] }
async function fetch(ok) {
  const any = ok.includes('*'), s = await G(), fits = (i) => ok.some((o) => o === '*' || o === i || (o.endsWith('*') && i.startsWith(o.slice(0, -1))))
  let k = s.bag.findIndex(fits); if (k >= 0) return k
  const take = s.hots.filter((h) => h[0].startsWith('take:') && fits(h[0].slice(5))); if (take.length && !any) { await use(take[0][0]); await rest(150) } else for (const [st, list] of Object.entries(stations)) { const want = list.findIndex(fits); if (want < 0) continue
    if (st === 'micro' && !s.bag.includes('bento')) { await use('take:bento'); await rest(150) }
    if (await use(st)) { await rest(250); if ((st === 'oden' || st === 'rice') && (await G()).busy) for (let i = 0; i < 8; i++) { const t = await p.evaluate(() => document.querySelector('.tip')?.textContent ?? ''); if (t.toLowerCase().includes(list[want].split('_')[1])) break; await p.mouse.wheel(0, 100); await rest(140) } ; if (st !== 'hot') await handwork(st === 'oden' || st === 'rice') } break }
  k = (await G()).bag.findIndex(fits); return k
}
/** Into the hands with the wheel, one thing further each time, as a player does: the number keys reach only the eight things on show. */
async function hold(id) { for (let i = 0; i < 40 && (await p.evaluate(() => window.__game.hand)) !== id; i++) { await p.mouse.wheel(0, 100); await rest(130) } }
const tried = {}, seen = new Set(), snap = async (k) => { if (!seen.has(k)) { seen.add(k); await rest(250); await shot(k) } }
let result = 'time is up', stuckAt = '', stuckN = 0
await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 }).catch(() => {}); await rest(1500); await shot('title'); let started = false
while (Date.now() - t0 < limit) {
  const s = await G(); if (!s || s.failed) { result = 'did not start'; break }
  if (/scroll is finished/i.test(s.page ?? '') && started) { result = 'done'; break }
  if ((s.night >= first + nights || (until && s.phase === until)) && s.playing) { result = 'done'; break }
  if (process.argv.includes('--met') && s.playing && !globalThis.metAll) { globalThis.metAll = 1; await p.evaluate(() => { for (const i of 'clerk hitotsume kappa lanternghost tanuki kitsune futakuchi granny urashima noppera teapot child forgotten office baker crane nurse student taxi zashiki inspector kasa yamabiko'.split(' ')) window.__game.state.stats['met.3.' + i] = 1 }) }
  { const at = JSON.stringify([s.night, s.phase, s.place, s.w, s.page]); if (at !== globalThis.still?.[0]) globalThis.still = [at, Date.now()]; else if (Date.now() - globalThis.still[1] > 300e3) { result = 'nothing moved for five minutes at ' + at.slice(0, 300) + ' in the hand ' + (await p.evaluate(() => window.__game.hand)) + ' pockets ' + s.bag; await shot('stuck'); break } }
  const sig = JSON.stringify([s.w, s.page, s.bag, s.statues, s.modal, s.w?.k === 'talk' && s.actors.find((a) => a[0] === s.w.who)?.slice(1).map((v) => Math.round(v * 5))]); // whoever is still walking in is not stuck if (sig === stuckAt) { if (++stuckN > 40) { result = 'stuck at ' + sig.slice(0, 300) + ' pose ' + s.pose + ' hots ' + JSON.stringify(s.hots.filter((h) => !h[0].startsWith('take')).slice(0, 6)) + ' actors ' + JSON.stringify(s.actors) + ' busy ' + s.busy; await shot('stuck'); break } } else { stuckAt = sig; stuckN = 0 }
  if (s.modal) {
    const page = (s.page ?? '').split('\n')[0]; await snap('page-' + page.replace(/\W+/g, '-').slice(0, 24))
    if (!started) { const c = p.getByRole('button', { name: /new|open the shop|begin/i }).first(); if (await c.count()) { await c.click(); await rest(400); const y = p.getByRole('button', { name: /yes|start|begin|new/i }).first(); if ((await G()).modal && !(await G()).playing && await y.count()) await y.click().catch(() => {}); started = true; await rest(2500); continue } }
    const pick = p.locator('.shade button:enabled:visible'); const names = await pick.allInnerTexts(); const go = names.findIndex((n) => /roll up|close|turn the page|resume|go on|wake up|begin|start|open|ready|good night|continue|done|close|leave|go to bed|sleep|finish|next|back to/i.test(n)); const free = names.findIndex((n) => /skim|wipe|trim|mop|fill/i.test(n))
    if (free >= 0) { for (const i of [0, 1, 2]) { await pick.nth((i * 2 + s.night) % 5).click(); await rest(80) } await snap('prep-chosen'); await pick.nth(5).click(); await rest(300); continue }
    if (go >= 0) await pick.nth(go).click({ timeout: 3000 }).catch((e) => bad('CRASH button cannot be clicked: ' + names[go] + ' ' + e.message.slice(0, 80))); else await p.keyboard.press('Escape'); await rest(500); continue
  }
  if (!s.playing && s.w?.k === 'over') { await snap('epilogue'); await key('KeyE'); await rest(400); if (Math.random() < 0.2) await snap('epilogue-later'); continue }
  if (!s.playing || (s.busy && !(await p.evaluate(() => !!document.querySelector('.tip.job'))))) { await rest(250); if (s.w?.k === 'fx') { await snap(`fx-${s.w.name}-a`); await rest(1200); await snap(`fx-${s.w.name}-b`) } continue }
  if (s.w.k === 'ask' && (s.hots.some((h) => h[0] === 'handles'))) { if (s.busy) await whose(); else { await use('handles'); await rest(700) } continue }
  if (s.w.k === 'ask' && s.busy && s.w.who === 'inspector') { await fromTin(); continue }
  if (s.busy) { await snap('hands-' + s.w.k); await handwork(); continue }
  const w = s.w

  { const known = { office: 'mustard', futakuchi: 'chopsticks', student: 'bag' }[w.who], id = 'beside:' + known; if (w.k === 'want' && !s.busy && known && s.hots.some((h) => h[0] === id) && (tried[w.who + s.night] = (tried[w.who + s.night] ?? 0) + 1) < 5) { await use(id); await rest(900); await snap(`beside-${s.night}-${known}`); log('put down ' + known); continue } } // what this regular reaches for goes beside it, unasked
  if (arg('bag', '') && !globalThis.filled) { globalThis.filled = 1; await p.evaluate((b) => { const s = window.__game.state; s.bag.unshift(...b); s.held = 0 }, arg('bag', '').split(',')); log('pockets ' + (await G()).bag); continue } // things kept from other nights
  if (!globalThis.begun) { globalThis.begun = Date.now() } if (!globalThis.greeted && w.who && !['_', 'me'].includes(w.who)) { globalThis.greeted = 1; log(`the first guest speaks ${((Date.now() - globalThis.begun) / 1000).toFixed(1)}s after the night began`) }

  if (w.k === 'say' || w.k === 'ask') { if (w.who !== '_') await snap(`n${s.night}-${s.place}-${w.who}`); if (w.k === 'say') { await key('KeyE'); await rest(50) } else { await snap('ask'); await key('Digit' + Math.min(w.opts.length, Number(arg('answer', 0)) || 1 + Math.floor(Math.random() * w.opts.length))); await rest(120) } continue }
  if (w.k === 'timer') { await rest(400); continue }
  await snap(`n${s.night}-${s.phase}-${s.place}`)
  if (w.k === 'talk' || w.k === 'want') {
    if (w.k === 'want') { const k = await fetch(s.accepts); if (k < 0) { log('could not get ' + s.accepts); await rest(200); continue } await hold((await G()).bag[k]) }
    const a = (await G()).actors.find((a) => a[0] === w.who); if (!a) { if (w.k === 'want') { await face(0, 1.9, s.place === 'shop' ? 0.4 : 4); await rest(120); await key('KeyE') } await rest(300); continue }
    if (w.k === 'talk' && s.place === 'shop' && a[3] > 1.7) { await rest(200); const n = (await G()).actors.find((x) => x[0] === w.who); if (!n || n[3] > 3.2 || Math.hypot(n[1] - a[1], n[3] - a[3]) > 0.02) continue } // still outside or walking in: wait, do not walk at the closed door. Standing still inside (the bench by the door): go there
    await walk(a[1], a[3], 2.4); await face(a[1], a[2] + 0.7, a[3]); await rest(150); if (w.k === 'want') await snap('give'); await key('KeyE'); await rest(250); continue
  }
  if (w.k === 'use') { if (!(await use('spot:' + w.spot))) { if (w.spot === 'door' && s.place === 'street') await round(1.75, 9.55); await rest(200) } await rest(300); continue }
  if (w.k === 'prep') { await snap('slip-from-afar'); if (await use('spot:slip')) await snap('slip'); await rest(300); continue } // the last clerk's slip on the counter
  if (w.k === 'end') { await use('bed'); await rest(300); await snap('in-bed'); continue } // the page is turned: into bed, and then the next night
  if (w.k === 'go') { const e = s.hots.find((h) => h[0].startsWith('exit')); if (e) await use(e[0]); await rest(500); continue }
  if (w.k === 'statues') { const bare = s.statues.findIndex((x) => !x); await snap('statues'); if (bare >= 0) { if (!s.bag.includes('hat_bundle')) { const k = s.bag.indexOf('scarf'); if (k >= 0) await hold('scarf') } await use('statue' + bare); await rest(200) } else await rest(400); continue }
  await rest(300)
}
await rest(600); await shot('end')
const g = await G(), speed = await p.evaluate(() => new Promise((r) => { const o = []; let l = performance.now(); const f = () => { const n = performance.now(); o.push(n - l); l = n; o.length < 180 ? requestAnimationFrame(f) : r([o.sort((a, b) => a - b)[90], o[170]].map((x) => +x.toFixed(1))) }; f() })).catch(() => [])
log(`${result} | night ${g?.night} ${g?.phase} ${g?.place} | ${shots} pictures in ${dir} | frame ms median, p95 ${speed} | ${JSON.stringify(await p.evaluate(() => window.__game?.info()).catch(() => null))}`)
for (const [e, n] of errors) console.log(`${n}x ${e}`)
await b.close(); await srv.close(); const ok = result === 'done' && ![...errors.keys()].some((e) => e.startsWith('CRASH')); console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
