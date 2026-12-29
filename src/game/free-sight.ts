// No turn of the head may end at a wall. Before the view goes to something, the way there is looked at: with a wall, a post or a curtain right before the eyes,
// the player first walks the few steps to where it can be seen, and turns then. Where there is no such step, the view stays as it is.
import * as THREE from 'three/webgpu'
import type { Player } from './player'
import { sight } from './ui/interaction'

type Free = Awaited<ReturnType<typeof sight>>
/** What stands nearer than this fills the view. Further away it is a part of the room. */
const NEAR = 2.4, SIDE = Math.tan((8 * Math.PI) / 180)
const to = new THREE.Vector3()

/** Does something taller than the eyes stand before them on the way to `at`? A counter or a shelf one looks over does not count, nor does the bar of a window. */
export function walled(free: Free, eye: THREE.Vector3, at: THREE.Vector3) {
  const x = at.x - eye.x, y = at.y - eye.y, z = at.z - eye.z, far = Math.hypot(x, z), k = Math.min(0.85, NEAR / (far || 1)); if (far < 0.3) return false
  const shut = (s: number, tilt: number) => !free(eye, to.set(eye.x + (x - z * s) * k, eye.y + y * k * tilt, eye.z + (z + x * s) * k))
  return shut(0, 1) && shut(0, 0) && (shut(SIDE, 0) || shut(-SIDE, 0))
}

export function freeSight(player: Player, camera: THREE.Camera, host: { scene: THREE.Object3D; /** People and the sky: nobody is a wall. */ skip: (o: THREE.Object3D) => boolean; /** The view belongs to something else: a film, work in the hands. */ busy: () => boolean; /** No steps by itself now. */ still: () => boolean }) {
  const read = (eye: THREE.Vector3, at: THREE.Vector3, room: number) => { const d = at.clone().sub(eye), far = Math.hypot(d.x, d.z) || 1; return sight(host.scene, host.skip, new THREE.Box3().setFromPoints([eye, eye.clone().addScaledVector(d, Math.min(1, NEAR / far)), eye.clone().setY(eye.y - 0.1)]).expandByVector(new THREE.Vector3(room, 0.1, room))) }
  /** The last answers: the same line is asked for again with every sentence. */
  const known: { eye: THREE.Vector3; at: THREE.Vector3; when: number; shut: boolean }[] = []
  player.asks = async (p, seconds, wish) => {
    let gone = false; const at = p.clone(), mine = () => player.wish === wish && !host.busy()
    for (let i = 0; i < 12; i++) {
      const eye = (player.seat ?? camera.position).clone(), now = performance.now(), old = known.find((q) => now - q.when < 8000 && q.eye.distanceTo(eye) < 0.12 && q.at.distanceTo(at) < 0.12)
      const shut = old ? old.shut : walled(await read(eye, at, 0.45), eye, at)
      if (!old) { known.unshift({ eye, at, when: now, shut }); known.length = Math.min(known.length, 8) }
      if (!mine()) return
      if (!shut) return player.face(at, seconds)
      if (gone || !player.standing || host.still()) { await new Promise((r) => setTimeout(r, 250)); if (!mine()) return; continue }
      gone = true; const free = await read(eye, at, NEAR + 1.6); if (!mine()) return
      const x0 = player.pos.x, z0 = player.pos.z, spot = new THREE.Vector3()
      const open = (x: number, z: number) => [0.4, 0.6, 0.8, 1].every((u) => player.fits(x0 + (x - x0) * u, z0 + (z - z0) * u))
      find: for (const r of [0.3, 0.5, 0.7, 0.9, 1.15, 1.4, 1.7]) for (let k = 0; k < 16; k++) { const x = x0 + Math.sin((k * Math.PI) / 8) * r, z = z0 + Math.cos((k * Math.PI) / 8) * r; if (open(x, z) && !walled(free, spot.set(x, eye.y, z), at)) { player.stroll(x, z); break find } }
    }
  }
}
