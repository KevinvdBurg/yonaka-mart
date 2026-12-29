// Somebody in the street on the way home, seen through the panes of the shop: one of the regulars, the very figure who stands at the counter on other nights.
import * as THREE from 'three/webgpu'
import type { Actor } from './contracts'

/** Where they stand for a while, a little to the side of the sign, and where whoever knocks stands: at the glass, whole in the pane beside the board. Shop coordinates. */
const FAR = 5.05, STOP = 0.62, END = 5.4, ROAD = -0.15, GLASS = new THREE.Vector3(0.6, ROAD, 4.12), PACE = 0.75
const REGULARS = ['nurse', 'singer', 'baker', 'granny', 'student'] as const

type Host = { load: (id: string) => Promise<Actor>; /** Sent to the graphics card before anybody sees it. */ ready: (o: THREE.Object3D) => Promise<void>; /** Whoever has a part tonight does not also walk by. */ busy: () => ReadonlySet<string>; eye: (a: Actor) => THREE.Vector3 }
export function strollers(host: Host) {
  const object = new THREE.Group(); object.name = 'passer-by'
  let who: Actor | null = null, loading = false, trip = 0, next = 2.5, count = 0, wants = false, step: 'none' | 'walks' | 'stands' | 'glass' = 'none', stays = 0, way = 1, held = 0, seen = 0
  const gone = () => { trip++; step = 'none'; held = 0; object.clear(); who?.dispose(); who = null }
  const at = (x: number) => new THREE.Vector3(x, ROAD, FAR)
  /** To one spot after another. False when something else came up on the way. */
  const go = async (...to: THREE.Vector3[]) => { const n = ++trip, a = who!; step = 'walks'; for (const p of to) { await a.goTo(p, PACE); if (n !== trip) return false } return true }
  const stand = (as: 'stands' | 'glass', s: number) => { step = as; stays = s }
  async function leave(still: boolean) { const a = who!; if (!still && !(await go(at(way * END)))) return; const n = ++trip; step = 'walks'; await a.vanish(0.6); if (n === trip) { gone(); next = 9 + ((seen * 3 + count * 5) % 7) } }
  async function fetch(night: number, still: boolean) {
    const taken = host.busy(), free = REGULARS.filter((x) => !taken.has(x)); if (!free.length) { next = 60; return }
    loading = true; const n = ++trip
    try {
      const a = await host.load(free[(night + count) % free.length]!); if (n !== trip) { a.dispose(); return }
      a.object.userData.reducedMotion = still; a.object.userData.night = night; a.object.userData.ground = () => ROAD; a.object.userData.seats = []
      count++; way = (night + count) % 2 ? 1 : -1; a.object.position.copy(at(still ? STOP : -way * END)); object.add(a.object)
      await host.ready(a.object); if (n !== trip) { a.object.removeFromParent(); a.dispose(); return }
      who = a; a.appear(0.6)
      if (still) { if (wants) a.object.position.copy(GLASS); stand(wants ? 'glass' : 'stands', 7) } else if (await go(at(STOP))) stand('stands', wants || count % 2 ? 6 : 0)
    } catch (e) { next = 30; console.warn('nobody passes by:', e) } finally { loading = false }
  }
  /** True in the picture in which somebody knocks. `knock`: it is time for that, and it stays so until it is done. `calm`: nothing else goes on just now. */
  return { object, /** The street to somebody else: gone at once, while nobody can see it. */ clear() { gone() }, update(dt: number, t: number, on: boolean, now: { night: number; still: boolean; knock: boolean; calm: boolean }): boolean {
    seen = now.night; wants = on && (wants || now.knock)
    if (!who) { if (!on) { if (loading) trip++; next = 2.5; count = 0 } else if (!loading && ((next -= dt) <= 0 || wants)) void fetch(now.night, now.still); return false }
    const a = who; a.update(dt, t, host.eye(a))
    if (!on) held = 0 // the board is turned: back from the door
    if (step === 'stands') {
      if (wants && !now.still) void go(GLASS).then((ok) => { if (ok) stand('glass', 0) })
      else if ((stays -= dt) <= 0) void leave(now.still)
    } else if (step === 'glass') {
      if (held > 0) held -= dt
      else if (wants && now.calm) { wants = false; held = 3; void a.act?.('wave'); return true }
      else if (!wants) { if (now.still) void leave(true); else void go(at(STOP)).then((ok) => { if (ok) void leave(false) }) }
    }
    return false
  } }
}
