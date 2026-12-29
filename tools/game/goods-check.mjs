// Goods seen through the window are drawn as one. Back inside every one of them must be there again: the fish tank once lost its cabinet.
// The pot on the counter must have its food: making the ladle job ready behind the title once emptied it.
// node tools/game/goods-check.mjs
import { game } from '../play/lib.mjs'
const g = await game(), p = await g.page({ night: 8, bare: true })
await p.evaluate(async () => { const G = window.__game; for (const w of ['aquarium', 'clock', 'jukebox', 'plant', 'fishbowl']) if (!G.state.owned.includes(w)) G.state.owned.push(w); await G.go('shop') }); await p.waitForTimeout(1200)
const masks = () => p.evaluate(() => { let o = window.__game.camera; while (o.parent) o = o.parent; const out = []; o.traverse((x) => { if (x.name === 'buy_aquarium' && x.children.length > 1 && x.children[0].name === 'buy_aquarium') x.traverse((k) => { if (k.isMesh && k.geometry.attributes.position.count === 2601) out.push(k.layers.mask) }) }); return out.join() })
let bad = 0; const step = async (route) => { for (const w of route) { await p.evaluate((w) => window.__game.go(w), w); await p.waitForTimeout(700) } const m = await masks(); const ok = m && !/\b0\b/.test(m); if (!ok) bad++; console.log(ok ? 'ok  ' : 'GONE', route.join(' > '), '| layers', m) }
for (const r of [['street', 'shop'], ['street', 'bridge', 'shop'], ['street', 'bridge', 'street', 'shop'], ['street', 'hill', 'street', 'shop'], ['stop', 'street', 'room', 'shop'], ['street', 'street', 'shop'], ['room', 'street', 'room', 'shop']]) await step(r)
const q = await g.page({ night: 3, skip: 'two', talk: false }); await q.evaluate(() => window.__game.go('shop')); await q.waitForTimeout(1000)
const food = () => q.evaluate(() => { let o = window.__game.camera; while (o.parent) o = o.parent; const all = []; o.traverse((x) => { if (x.userData.pot && x.parent.name === 'loose shop') all.push(x.visible) }); return [all.filter(Boolean).length, all.length] })
let pot = await food(); for (let i = 0; i < 24 && pot[0] === 12; i++) { await q.waitForTimeout(500); pot = await food() } // the jobs are made ready behind the game, some seconds after it begins
if (pot[1] !== 12 || pot[0] !== 12) bad++; console.log(pot[0] === 12 ? 'ok  ' : 'GONE', `pieces of food in the pot: ${pot[0]} of 12`)
await g.close(); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
