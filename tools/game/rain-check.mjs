// Does anything rain where it does not rain? node tools/game/rain-check.mjs
// Every weather of all fourteen nights, in every place outside and in the shop: the streaks and splashes, the rings on the wet road, the drops on the glass (they follow `wetness`), and the weather the sound and the steps get.
// Then: the rain stops, and all of it has to thin out and be gone after 20 seconds. And on the hill of night 14 it gets light while the story still says rain.
import { game } from '../play/lib.mjs'
const WET = ['rain', 'showers', 'storm', 'drizzle'], NIGHTS = [[1, 'rain'], [1, 'clear'], [2, 'showers'], [3, 'fog'], [4, 'snow'], [5, 'drizzle'], [6, 'storm'], [6, 'clear'], [7, 'clear'], [8, 'drizzle'], [8, 'snow'], [9, 'still'], [10, 'wind'], [11, 'clear'], [12, 'wind'], [13, 'clear'], [14, 'rain'], [14, 'clear']]
const PLACES = ['street', 'shop', 'hill', 'bridge', 'stop'], g = await game({ width: 480, height: 300 }), p = await g.page({ night: 1, talk: false }); let bad = 0
await p.evaluate(async () => {
  const w = await import('/src/game/wet.ts'), r = await import('/src/fx/ripples.ts'), a = await import('/src/game/audio/index.ts'), pl = await import('/src/game/places.ts'), G = window.__game, wait = () => new Promise((f) => requestAnimationFrame(f))
  window.__rain = { wait, look: () => { const here = G.place, out = ['shop', 'room', 'tower'].includes(here) ? 'street' : here, ms = (G.world.built.get(out)?.rains ?? []).filter((m) => m.visible); return { falls: ms.reduce((n, m) => n + m.count, 0), rings: +r.rings.value.toFixed(2), glass: +w.wetness(out).toFixed(2), sound: (a.audio ?? a.default)?.stats?.()?.weather ?? '?', means: pl.weatherAt(here, G.state), road: pl.weatherAt('street', G.state) } } }
})
console.log('night weather   | ' + PLACES.map((x) => x.padEnd(24)).join('| ') + '\n                | ' + PLACES.map(() => 'falls rings glass sound  ').join('| '))
for (const phase of ['night', 'dawn']) for (const [night, weather] of phase === 'dawn' ? NIGHTS.filter(([n, w]) => w !== 'clear' || n === 14) : NIGHTS) {
  const cells = []
  for (const place of PLACES) {
    const r = await p.evaluate(async ([night, weather, place, phase]) => { const G = window.__game, s = G.state; s.night = night; s.weather = weather; s.phase = phase; await G.go(place); for (let i = 0; i < 4; i++) await window.__rain.wait(); return window.__rain.look() }, [night, weather, place, phase])
    const should = WET.includes(r.means), ok = should ? r.falls > 0 && r.glass === 1 : r.glass === 0 && r.falls === 0, heard = r.sound === '?' || WET.includes(r.sound) === should
    const rings = r.rings === (WET.includes(r.road) ? 1 : 0) // they lie on the road and the river, so they follow the street, also seen from the hill
    if (!ok || !heard || !rings) bad++; cells.push(`${String(r.falls).padStart(5)} ${String(r.rings).padStart(5)} ${String(r.glass).padStart(5)} ${r.sound.padEnd(6)}${ok && heard && rings ? ' ' : '!'}`)
  }
  console.log(`${String(night).padStart(3)} ${phase === 'dawn' ? 'dawn (' + weather + ')' : weather}`.padEnd(16) + '| ' + cells.join('| '))
}
const stops = async (what, begin) => { const seen = []; await p.evaluate(begin); for (const at of [0, 5, 5, 5, 7]) { await p.waitForTimeout(at * 1000); const r = await p.evaluate(() => window.__rain.look()); seen.push(r) } const end = seen.at(-1), falling = seen.every((r, i) => !i || r.glass <= seen[i - 1].glass), ok = falling && end.falls === 0 && end.glass === 0 && seen[1].glass > 0; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'MISS'} ${what}: falls ${seen.map((r) => r.falls).join(' > ')}, glass ${seen.map((r) => r.glass).join(' > ')}, sound ${end.sound}`) }
await p.evaluate(async () => { const G = window.__game, s = G.state; s.night = 6; s.phase = 'night'; s.weather = 'storm'; await G.go('street') }); await stops('night 6, the storm stops', () => { window.__game.state.weather = 'clear' })
await p.evaluate(async () => { const G = window.__game, s = G.state; s.night = 14; s.phase = 'break'; s.weather = 'rain'; await G.go('hill') }); await stops('night 14, it gets light on the hill', () => { window.__game.state.people.push({ who: 'kasa', spot: 'far' }) })
console.log('errors', g.errors.length, g.errors[0] ?? ''); if (g.errors.length) bad++; console.log(bad ? `MISS ${bad}` : 'PASS'); await g.close(); process.exit(bad ? 1 : 0)
