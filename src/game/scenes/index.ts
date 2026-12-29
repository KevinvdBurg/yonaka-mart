// The three dearest things for the shop each have one small scene when they are used: the jukebox plays its song and whoever is there moves
// along, the light of the aquarium fills the room, and a cat lives under the kotatsu. Nothing here waits for the player or holds the story up.
import * as THREE from 'three/webgpu'
import { smoothstep, positionGeometry, float, mix, vec3 } from 'three/tsl'
import { audio, type Sfx } from '../audio'
import { castLight } from '../cast/shade'
import { frames } from '../../engine/frame'
import type { Actor, Place } from '../contracts'
import type { createCats } from '../cats'
import type { Player } from '../player'
import type { State } from '../story/engine'
import { painted, prop } from '../props'
import { shopFloor } from '../walk'
import { fitLight, glow, WATER_SECONDS } from './light'
import { BEATS, BPM, type Song } from './song'
import { kotatsuScene } from './kotatsu'

export type ScenesHost = {
  camera: THREE.PerspectiveCamera; player: Player; cats: ReturnType<typeof createCats>; reduced(): boolean; state(): State | null; here(): Place | undefined
  /** What stands loose in the shop now: it is built anew every so often. */ loose(): THREE.Object3D | undefined
  people(): Actor[]; save(): void; say(text: string): void; sound(n: Sfx, at: THREE.Vector3, gain?: number): void
}
type Id = 'jukebox' | 'aquarium' | 'kotatsu'
const AFTER: Record<Id, string> = { jukebox: 'Nobody chose that song. Everybody knew it.', aquarium: 'For a while the shop is under water. Nobody minds.', kotatsu: 'You only meant to sit for a minute.' }
const S = THREE.MathUtils.smoothstep, PI = Math.PI, BOX = new THREE.Vector3(-3.9, 0.7, -2.13)
const mark = (id: string) => { let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n }
type Dance = { lean: number; nod: number; tilt: number; lift: number; crouch: number }

export function createScenes(host: ScenesHost) {
  const object = new THREE.Group(); object.name = 'scenes'; frames.shop.group.add(object)
  const kotatsu = kotatsuScene({ player: host.player, cats: host.cats, reduced: host.reduced, night: () => host.state()?.night ?? 0, sound: host.sound }, object)
  // the bands of the jukebox's arch while it plays: the same paint, with the lamps behind it on
  const lamps = painted(false, (c: any) => { const p = positionGeometry as any, high = c.r.max(c.g).max(c.b), arch = smoothstep(0.12, 0.15, p.z).mul(smoothstep(0.1, 0.25, high)).mul(smoothstep(0.17, 0.2, p.xz.x.abs().max(p.y.sub(0.72)))); return c.mul(mix(float(1), float(3.2).add((glow.beat as any).mul(PI).add(p.y.mul(5)).sin().mul(0.35)), arch.mul(glow.records as any))).add(vec3(0)) })
  { const g = (prop('buy_jukebox').children[0] as THREE.Mesh).geometry, ready = new THREE.Mesh(g, lamps); ready.visible = false; object.add(ready) } // only so that it is made ready with the rest
  let warmed = false
  let song: Song | null = null, tune = -1, faded = 1, water = -1, dry = 1, before: { mesh: THREE.Mesh; was: THREE.Material | THREE.Material[] }[] = [], group: THREE.Object3D | undefined, worn = ''
  const dancers = new Map<Actor, { x: number; z: number; still: number }>()
  const owned = (id: Id) => !!host.state()?.owned.includes(id)
  /** Once in a story, after the scene has been seen to its end. */
  function told(id: Id) { const s = host.state(); if (!s || s.facts['scene_' + id]) return; s.facts['scene_' + id] = true; host.say(AFTER[id]); host.save() }
  /** The two bought things that move or shine wear another paint for as long as that lasts. */
  function dress() {
    const now = host.loose(), want = (tune >= 0 ? 'j' : '') + (kotatsu.stirring ? 'k' : ''); if (now === group && want === worn) return
    for (const b of before) b.mesh.material = b.was; before = []; group = now; worn = want; if (!want || !now) return
    const put = (name: string, body: THREE.Material, line?: THREE.Material) => {
      const mesh = now.children.find((o) => o.name === name)?.children[0] as THREE.Mesh | undefined; if (!mesh) return
      before.push({ mesh, was: mesh.material }); mesh.material = body
      const rim = line && (mesh.children.find((c) => (c as THREE.Mesh).geometry === mesh.geometry) as THREE.Mesh | undefined); if (rim) { before.push({ mesh: rim, was: rim.material }); rim.material = line! }
    }
    if (tune >= 0) put('buy_jukebox', lamps); if (kotatsu.stirring) put('buy_kotatsu', kotatsu.cloth, kotatsu.edge)
  }
  function rest(a: Actor) { delete a.object.userData.dance; dancers.delete(a) }
  /** Everybody in their own way, on the beat: who they are decides which. They stop one after the other. */
  function dance(dt: number) {
    const people = tune >= 0 ? host.people() : []; for (const a of dancers.keys()) if (!people.includes(a)) rest(a)
    const calm = host.reduced(), line = people.map((a) => ({ a, n: mark(a.id) })).sort((p, q) => p.n - q.n)
    line.forEach(({ a, n }, i) => {
      const o = a.object, d = dancers.get(a) ?? { x: o.position.x, z: o.position.z, still: 0 }; dancers.set(a, d)
      const goes = Math.hypot(o.position.x - d.x, o.position.z - d.z) > 0.0015; d.x = o.position.x; d.z = o.position.z; d.still = Math.max(0, Math.min(1, d.still + (goes ? -3 : 1.4) * dt))
      const last = BEATS - 3 + (line.length > 1 ? (3.5 * i) / (line.length - 1) : 1), first = 1 + (n % 5) * 0.8, k = S(tune, first, first + 3) * (1 - S(tune, last, last + 1.6)) * faded * (0.25 + 0.75 * d.still)
      const own = 0.85 + ((n >> 3) % 5) * 0.08, b = tune + 0.12 /* the springs of a body come a little late */, seated = shopFloor.stands.seat![2] - o.position.z < 0.15 && o.position.x > 2, kind = a.height < 1.25 && !seated ? 2 : (n >> 6) % 2
      const w = (o.userData.dance ??= { lean: 0, nod: 0, tilt: 0, lift: 0, crouch: 0 }) as Dance, dip = 0.5 - 0.5 * Math.cos(b * 2 * PI), side = (n >> 2) % 2 ? 1 : -1
      w.lean = w.nod = w.tilt = w.lift = w.crouch = 0
      if (calm) w.nod = 0.09 * k * dip
      else if (kind === 0) { w.lean = side * 0.11 * own * k * Math.sin(b * PI); w.tilt = side * 0.09 * k * Math.sin(b * PI - 0.5); w.nod = 0.02 * k * dip }
      else if (kind === 1) { w.nod = 0.22 * own * k * dip; w.lean = side * 0.045 * k * Math.sin((b * PI) / 2); w.crouch = 0.03 * k * dip }
      else { const u = ((b % 2) + 2) % 2, up = u < 1 ? Math.sin(u * PI) : 0; w.lift = 0.11 * own * k * d.still * up; w.crouch = 0.12 * k * (u >= 1 ? Math.sin((u - 1) * PI) : 0); w.lean = side * 0.04 * k * Math.cos(b * PI) }
    })
  }
  /** Two o'clock strikes in the middle of the song: the world holds its breath, and so does the jukebox. Afterwards, in that hour, it plays like at any other. */
  let hour: string | undefined; const strikes = () => host.state()?.fx === 'two' && hour !== 'two'
  function endSong(seconds: number) { song?.stop(seconds, strikes()); song = null }
  function play() { if (tune >= 0) return; host.sound('latch', BOX, 0.7); hour = host.state()?.fx; song = audio.song(); tune = 0; faded = 1; glow.beat.value = 0 }
  function dive() { if (water >= 0) return; water = 0; dry = 1; host.sound('pour', new THREE.Vector3(4.2, 0.7, -2), 0.25) }
  function reset() { endSong(0.3); tune = water = -1; glow.records.value = glow.water.value = 0; for (const a of [...dancers.keys()]) rest(a); kotatsu.hide(); dress() }
  const p = new THREE.Vector3(), hot = (id: Id, at: THREE.Vector3, reach: number, wide: number, text: string, idle: () => boolean, act: () => void) => ({ id: 'scene:' + id, at, reach, wide, label: () => (owned(id) && idle() ? text : null), act, blocked: () => false })
  const all = [
    hot('jukebox', new THREE.Vector3(-3.9, 0.95, -2.13), 2.2, 1.2, 'Play a song', () => tune < 0, play),
    hot('aquarium', new THREE.Vector3(4.12, 0.8, -2.0), 2.2, 1.2, 'Watch the fish', () => water < 0, dive),
    hot('kotatsu', new THREE.Vector3(2.85, 0.5, 2.35), 2.0, 1.1, 'Sit down at the kotatsu', () => !host.player.seat, () => void kotatsu.sit()),
  ]
  return {
    object, hots: () => (host.here() === 'shop' ? all : []), reset,
    /** The baked shop gets the paint that the light of the scenes is laid on. Once, before the first picture. */
    fit(shop: THREE.Object3D) {
      if (warmed) return; warmed = true
      const n = fitLight(shop); if (!n) console.warn('scenes: no paint of the shop to lay light on')
    },
    /** For checks. */ get running() { return { jukebox: tune >= 0, aquarium: water >= 0, kotatsu: kotatsu.running, cat: kotatsu.cat, dancing: dancers.size, beat: tune, water, fish: glow.fish.value, clock: glow.clock.value } },
    update(dt: number, playing: boolean) {
      const inside = playing && host.here() === 'shop'
      if (tune >= 0) {
        if (song) { const b = song.beat; tune = Math.max(tune, b, 0) } else tune += (dt * BPM) / 60
        if (!inside || strikes()) { faded = Math.max(0, faded - dt / 1.2); if (song) endSong(1.2) }
        else if (song) { p.copy(BOX).applyMatrix4(host.camera.matrixWorldInverse); const d = p.length(); song.update(1 / (1 + 0.035 * d * d), Math.max(-0.7, Math.min(0.7, p.x / (d + 1)))) }
        glow.beat.value = host.reduced() ? 0 : tune; glow.records.value = S(tune, 0, 3) * (1 - S(tune, BEATS - 1, BEATS + 2.3)) * faded
        if (faded <= 0) { tune = -1; glow.records.value = 0 } else if (tune > BEATS + 2.5) { endSong(1); tune = -1; glow.records.value = 0; told('jukebox') }
        dance(dt)
      }
      if (water >= 0) {
        water += dt; if (!inside) dry = Math.max(0, dry - dt / 1.2)
        const k = S(water, 0, 2.6) * (1 - S(water, WATER_SECONDS - 3.6, WATER_SECONDS)) * dry
        glow.water.value = k; glow.fish.value = host.reduced() ? 0 : 1; glow.clock.value = host.reduced() ? 3 : water
        if (dry <= 0) { water = -1; glow.water.value = 0 } else if (water >= WATER_SECONDS) { water = -1; glow.water.value = 0; told('aquarium') }
        else { // the loose things and the people stand in the same light. Both are told anew in every frame, so this never adds up
          frames.shop.tint.multiply(tint.setRGB(1 - 0.42 * k, 1 - 0.32 * k, 1 - 0.24 * k)); if (inside) for (let i = 0; i < 3; i++) { castLight.warm[i]! *= 1 - [0.36, 0.28, 0.22][i]! * k; castLight.cool[i]! *= 1 - [0.3, 0.12, 0.08][i]! * k }
        }
      }
      if (!inside) { if (kotatsu.running || kotatsu.cat) kotatsu.hide() } else if (kotatsu.update(dt, host.camera)) told('kotatsu')
      dress()
    },
  }
}
const tint = new THREE.Color()
