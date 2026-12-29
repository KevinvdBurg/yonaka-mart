// Sitting down at the kotatsu. Something moves under the quilt, and one of the two cats of the street comes out from under it and lies down.
import * as THREE from 'three/webgpu'
import { positionGeometry, positionLocal, smoothstep, uniform, vec3 } from 'three/tsl'
import { painted, prop } from '../props'
import { wareSpots } from '../places'
import type { createCats, IndoorCat } from '../cats'
import type { Player } from '../player'
import type { Sfx } from '../audio'

const S = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp
const [AT, TURN] = wareSpots.kotatsu!
/** Where one sits, on the floor at the near end; where the cat puts its head out, and where it stays. Shop coordinates, yaw 0 looks to +z. */
const SEAT = new THREE.Vector3(1.86, 0.98, 2.62), OUT = { x: 2.6, z: 2.16, yaw: -1.35 }, LIES = { x: 2.4, z: 2.1, yaw: -0.98 }
export const CAT_SECONDS = 15

export type KotatsuHost = { player: Player; cats: ReturnType<typeof createCats>; reduced(): boolean; night(): number; sound(n: Sfx, at: THREE.Vector3, gain?: number): void }
export function kotatsuScene(host: KotatsuHost, object: THREE.Group) {
  const pair: IndoorCat[] = host.cats.indoor(); for (const c of pair) object.add(c.object)
  // the quilt with something under it: a lump at a spot, and the hem that is lifted there. In the kotatsu's own coordinates
  const lump = uniform(new THREE.Vector3()), high = uniform(0), hem = uniform(0)
  const moved = (from: any) => {
    const p = positionLocal, d = p.xz.sub(lump.xz as any), knot = d.dot(d).mul(-38).exp().mul(high), over = d.dot(d).mul(-13).exp().mul(hem), cloth = smoothstep(0.44, 0.34, p.y), away = p.xz.normalize(), push = knot.mul(0.25).add(over.mul(0.1))
    return from.add(vec3(away.x.mul(push), over.min(1).mul(p.y.mul(-0.62).add(0.27)).max(0).add(knot.mul(0.07)), away.y.mul(push)).mul(cloth)) // over the back of the cat it lies like cloth: as high as the back, never lower
  }
  const sample = prop('buy_kotatsu').children[0] as THREE.Mesh, cloth = painted(false); cloth.positionNode = moved(positionLocal)
  const rim = sample.children.find((c) => (c as THREE.Mesh).geometry === sample.geometry) as THREE.Mesh, edge = (rim.material as THREE.MeshBasicNodeMaterial).clone(); edge.positionNode = moved((rim.material as THREE.MeshBasicNodeMaterial).positionNode)
  { const d = positionGeometry.xz.sub(lump.xz as any); edge.maskNode = d.dot(d).mul(-13).exp().mul(hem).lessThan(0.2).or(positionGeometry.y.greaterThan(0.4)) } // where the cloth is lifted its line would come through the folds
  const ready = new THREE.Mesh(sample.geometry, cloth); ready.add(new THREE.Mesh(rim.geometry, edge)); ready.visible = false; object.add(ready) // only so that both are made ready with the rest
  const local = (x: number, z: number, out: THREE.Vector3) => { const dx = x - AT[0], dz = z - AT[2], c = Math.cos(TURN), s = Math.sin(TURN); return out.set(dx * c - dz * s, 0, dx * s + dz * c) }
  let t = -1, cat: IndoorCat | null = null, there = false, clock = 0, heard = 0, seat: THREE.Vector3 | null = null, stir = -1
  const eye = new THREE.Vector3(), v = new THREE.Vector3()
  /** The head towards the player's eyes, from where the cat is. */
  const toEye = () => { const o = cat!.object, dx = eye.x - o.position.x, dz = eye.z - o.position.z; const a = Math.atan2(dx, dz) - o.rotation.y; return { yaw: THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.2, 1.2), nod: -Math.min(0.55, Math.atan2(eye.y - 0.32, Math.hypot(dx, dz))) } }
  function hide() { t = -1; stir = -1; there = false; high.value = hem.value = 0; if (cat) cat.object.visible = false; cat = null; host.cats.away(null) }
  return {
    get running() { return t >= 0 }, get seated() { return !!seat && host.player.seat === seat }, get cat() { return there ? cat!.name : null },
    /** The paint of the quilt while something is under it. */ cloth, edge, get stirring() { return high.value > 0.001 || hem.value > 0.001 },
    /** True when something begins. */
    sit() {
      seat = SEAT.clone(); host.player.seat = seat; host.player.glance(v.set(2.5, 0.3, 2.16), 1.6); host.sound('cloth', v, 0.6)
      if (there) { stir = 0; return false } // it is asleep there already: one eye, and on it sleeps
      if (t >= 0) return false
      cat = pair[host.night() % 2]!; t = 0; heard = 0; return true
    },
    hide,
    /** Returns true at the moment the scene is over. */
    update(dt: number, camera: THREE.Camera) {
      clock += dt; if (!cat) return false
      eye.setFromMatrixPosition(camera.matrixWorld)
      const calm = host.reduced(), o = cat.object
      let over = false
      if (t >= 0) {
        t += dt
        // first a lump that comes along the skirt from the far corner, stops, and comes on
        const come = 0.55 * S(t, 1.5, 3) + 0.45 * S(t, 3.7, 4.7), lx = 2.62, lz = lerp(2.74, OUT.z, come)
        local(lx, lz, lump.value)
        high.value = S(t, 1.2, 1.9) * (1 - S(t, 4.9, 6)) * (calm ? 1 : 1 + 0.22 * Math.sin(t * 8) * (1 - S(t, 4.4, 4.8)))
        hem.value = S(t, 4.5, 5.5) * (1 - 0.3 * S(t, 11.4, 13))
        if (heard < 1 && t > 1.5) { heard = 1; host.sound('cloth', v.set(lx, 0.2, lz), 0.5) }
        if (heard < 2 && t > 3.7) { heard = 2; host.sound('cloth', v.set(lx, 0.2, lz), 0.4) }
        if (t > 4.5 && !o.visible) { host.cats.away(cat.name); o.visible = true }
        if (heard < 3 && t > 6.6) { heard = 3; host.sound('mew' as Sfx, v.set(2.3, 0.3, 2), 0.6) }
        // the head, a long look, then the rest of it: three slow steps, turning, until it lies along the hem
        const head = S(t, 4.6, 5.9), steps = [8.2, 9.2, 10.2].reduce((n, a) => n + S(t, a, a + 0.9) / 3, 0), low = S(t, 11.8, 13.6), look = toEye()
        o.position.set(lerp(lerp(2.86, OUT.x, head), LIES.x, steps), 0, lerp(OUT.z, LIES.z, steps)); o.rotation.y = lerp(OUT.yaw, LIES.yaw, steps * steps * (3 - 2 * steps))
        const blink = calm ? 0 : S(t, 7, 7.25) * (1 - S(t, 7.5, 7.8)), gaze = S(t, 5.7, 6.5) * (1 - 0.75 * S(t, 8.2, 8.8) * (1 - S(t, 10.9, 11.4))) * (1 - low)
        if (t > 5) local(lerp(lx, o.position.x + 0.16, S(t, 5, 6)), lerp(lz, o.position.z + 0.02, S(t, 5, 6)), lump.value)
        cat.pose({ yaw: look.yaw * gaze, nod: lerp(0.1, look.nod, gaze) * (1 - low) + 0.02 * low, low, out: 1 - low, shut: Math.max(0.12, blink * 0.9, S(t, 12, 14)), breath: Math.sin(clock * 1.6), long: S(t, 8.2, 8.6) * (1 - S(t, 10.7, 11.3)) * (0.6 + 0.4 * Math.sin((t - 8.2) * 6.28)) })
        if (heard < 4 && t > 11.6) { heard = 4; host.sound('purr' as Sfx, v.set(LIES.x, 0.2, LIES.z), 0.8) }
        if (t >= CAT_SECONDS) { t = -1; there = true; high.value = 0; over = true }
      } else if (there) {
        if (stir >= 0 && (stir += dt) > 7) stir = -1
        const up = stir < 0 ? 0 : S(stir, 0.9, 2.1) * (1 - S(stir, 4.6, 6.4)), look = toEye()
        o.position.set(LIES.x, 0, LIES.z); o.rotation.y = LIES.yaw
        cat.pose({ yaw: look.yaw * up, nod: lerp(0.02, look.nod, up), low: 1 - up, out: 0, shut: 1 - 0.8 * up, breath: Math.sin(clock * 1.6), long: 0 })
      }
      cat.shine(); return over
    },
  }
}
