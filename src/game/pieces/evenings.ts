// Three evenings that begin another way, and three bedrooms that do not look like the others from the pillow.
// Night 5: the shop is dark until you pull the cord. Night 7: a post in the street. Night 10: the page is on the post box.
import * as THREE from 'three/webgpu'
import { smoothstep, uniform, uv, vec3 } from 'three/tsl'
import type { Sfx } from '../audio'
import type { Look, Place } from '../contracts'
import type { Built } from '../places'
import type { State, Wait } from '../story/engine'
import { frames } from '../../engine/frame'
import { propTint, solid } from '../props'
import { drawn, glow, join, line, paper, picture, round, tube, type V3 } from './kit'

import { breath, loose } from './curtain'
import { POST, postPiece } from './post'
import { sills } from './sills'

/** What the hands do with the post (hands/once.ts) and what the mallet in the street makes of it. */
export const knocks = { n: 0, held: false }
/** Beside the door, in front of the window seat: out of the way of whoever comes in. */
export const GLASS_SIDE = new THREE.Vector3(2.3, -0.15, 4.35)
const CORD: V3 = [0.62, 1.62, -2.02], BY_FAX: V3 = [0.12, 1.0, -3.02], BY_POT: V3 = [-0.42, 1.0, -1.84], ON_BOX: V3 = [-1.02, 0.42, 10.46], ON_POSTBOX: V3 = [4.9, 0.93, 3.6]

type Host = { umbrella(): THREE.Object3D; sound(name: Sfx, at: V3, place: 'shop' | 'street', gain: number): void; caption(text: string): void; reduced(): boolean }

export function evenings(host: Host) {
  const page = () => { const t = drawn(192, 256, (x) => { paper(x, 192, 256); x.strokeStyle = '#4a3a34'; x.lineCap = 'round'; for (let c = 0; c < 5; c++) for (let r = 0; r < 9 - (c % 3) * 2; r++) { x.lineWidth = 3 + ((c * 7 + r * 5) % 3); x.beginPath(); x.moveTo(158 - c * 31 - 6, 30 + r * 22); x.lineTo(158 - c * 31 + ((r * 13) % 9), 38 + r * 22 + ((c * 5 + r) % 6)); x.stroke() } })
    const m = picture(t, vec3(0.92, 0.82, 0.66).mul(propTint)); m.side = THREE.DoubleSide; return new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.28, 8, 8), m) }
  const put = (o: THREE.Object3D, p: 'shop' | 'room' | 'street', at: V3) => { o.position.set(...at); o.visible = false; frames[p].group.add(o); return o }

  // the shop on night 5
  const cord = put(solid(join([line('#c9b083', [[0, 1.35, 0], [0.004, 0.7, 0], [0, 0.06, 0]], 0.0045, 8), tube('#a83a2c', 0.017, 0.075, [0, 0.03, 0]), tube('#d9b06c', 0.011, 0.02, [0, 0.077, 0])]), 0.0012), 'shop', CORD)
  const sheet = put(page(), 'shop', [BY_FAX[0], 0.968, BY_FAX[2]]); sheet.rotation.set(-Math.PI / 2, 0, 0.18)
  const shine = uniform(0), fax = put(new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.8), glow(vec3(0.1, 0.19, 0.17).mul(round()).mul(shine))), 'shop', [-0.3, 1.2, -2.86])

  // the street on nights 7 and 10
  let made: ReturnType<typeof postPiece> | null = null // on the evening itself, when the letters are there to be brushed
  const boxed = put(page(), 'street', [ON_BOX[0], 0.404, ON_BOX[2]]); boxed.rotation.set(-Math.PI / 2, 0, Math.PI - 0.3); boxed.scale.setScalar(0.8)
  const blown = put(page(), 'street', [4.86, 0.92, 3.36]) // the wind presses it round the red pillar; one lower corner is loose
  { const g = (blown as THREE.Mesh).geometry, p = g.attributes.position!, R = 0.236; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = x / R + 0.2, free = Math.max(0, x / 0.105 - y / 0.14 - 0.9) * 0.032, r = R + 0.004 + free; p.setXYZ(i, Math.sin(a) * r, y + x * 0.1 + free * 0.4, Math.cos(a) * r) } g.computeVertexNormals() }

  // the bedroom: somebody's umbrella, blown along over the road on the windy night, and the light of the sign from below
  const loosed = put(host.umbrella(), 'room', [0, -0.4, -7.6]), GUST = { far: 6.5, pace: 1.7, every: 19 }; loosed.children[0]!.position.set(0, 0, 0); loosed.children[0]!.rotation.set(0, 0, 0)
  const below = put(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.88), glow(vec3(0.6, 0.36, 0.13).mul(smoothstep(1, 0, uv().y)).mul(0.5))), 'room', [0.5, 1.22, -1.735])

  const inWindow = sills(frames.room.group)
  const unlit = (p: Place, s: State) => p === 'room' && s.phase === 'dusk' && (s.night === 5 ? !s.facts.lamp_5 : s.night === 6 && s.facts.lamp_6 === 'out' /* the draught, in the story */)
  const level: Partial<Record<Place, number>> = { shop: 1, room: 1 }
  let fresh = true, since = 0, beat = 0, tea = -1, gust = 2.2, told = '', swing = 9, struck = 0
  let mate: Mate | null = null, pained = false
  return {
    /** The tanuki is there: only then does the hammer swing. */
    set mate(who: Mate | null) { mate = who; made?.hold(null) },
    unlit,
    /** How much of a place's own lamps is on: 0..1. */
    lamps: (p: Place) => level[p] ?? 1,
    /** Where tonight's page lies when it is not on the desk upstairs, and what stands in the way in the street. */
    spots(b: Built, s: State) {
      if (b.id === 'shop') { b.spots.desk = lies(s.night); b.spots.lamps = CORD }
      if (b.id === 'street') { b.spots.post = [POST[0], 1.15, POST[2]]; b.spots.desk = s.night === 10 ? [ON_POSTBOX[0], ON_POSTBOX[1], ON_POSTBOX[2]] : ON_BOX; const i = b.ground.solid.indexOf(FOOT), on = stands(s); if (on && i < 0) b.ground.solid.push(FOOT); else if (!on && i >= 0) b.ground.solid.splice(i, 1) }
    },
    update(dt: number, t: number, s: State, w: Wait, here: Place, playing: boolean, look: Look) {
      const dusk = s.phase === 'dusk', night = s.night, use = w.k === 'use' ? w.spot : '', go = w.k === 'go' ? w.place : ''
      // lamps: down at once when the night begins, up with the hand that pulls the cord
      const dark = night === 5 && dusk && use !== 'sign', goal = { shop: dark ? 0.03 : 1, room: unlit('room', s) ? 0.05 : 1 }
      for (const p of ['shop', 'room'] as const) level[p] = fresh || (goal[p] < level[p]! && night !== 6 /* there it is a draught */) ? goal[p] : level[p]! + (goal[p] - level[p]!) * (1 - Math.exp(-dt * 6))
      fresh = !playing
      cord.visible = night === 5 && dusk; sheet.visible = dusk && (night === 5 || night === 8 || night === 9); if (sheet.visible) { sheet.position.set(lies(night)[0], 0.968, lies(night)[2]); sheet.rotation.z = night === 8 ? Math.PI + 0.12 : 0.18 /* towards whoever reads it */ } fax.visible = dark && here !== 'street'; shine.value = 0.75 + (host.reduced() ? 0 : 0.12 * Math.sin(t * 2.3))
      const on7 = stands(s), working = on7 && dusk && s.frames.some((f) => f.b === 'n7_post'), hits = working && !!mate && (go === 'street' || w.k === 'talk')
      const post = on7 ? (made ??= postPiece()) : made; if (hits) pained = false
      const done = on7 && (!working || (!hits && use !== 'post' && !early(s)))
      if (post) { post.show(on7, done); post.beam.visible = !knocks.held; post.hold(working && !done && mate ? mate.object : null); if (working && done && !pained) { pained = true; void mate?.act?.('rub') } }
      boxed.visible = use === 'desk' && night === 7 && here === 'street'
      blown.visible = night === 10 && dusk && (go === 'street' || use === 'desk'); if (blown.visible && !host.reduced()) blown.rotation.y = 0.012 * Math.sin(t * 5.3)
      loose.value = night === 10 && dusk ? 1 : 0; const free = frames.room.group.getObjectByName('loose curtain'); if (free) free.visible = loose.value > 0; if (!host.reduced()) breath.value += dt; loosed.visible = night === 12 && dusk && here === 'room' && !host.reduced(); below.visible = unlit('room', s)
      if (loosed.visible) { // from one side of the window to the other, past the lamps of the houses opposite, and after a while once more
        if (playing) gust += dt; const x = (gust % GUST.every) * GUST.pace - GUST.far; loosed.visible = x < GUST.far + 1.5
        loosed.position.set(0.6 + x, -0.42 + 0.26 * Math.sin(x * 0.75) + 0.07 * Math.sin(t * 2.7) /* seen through the lower panes from the desk */, -7.6 + 0.4 * Math.sin(x * 0.5)); loosed.rotation.set(0.35 * Math.sin(x * 0.9), x * 0.8, -1.05 + 0.5 * Math.sin(x * 1.1 + 1))
      }
      inWindow(night)
      // sounds from where you are not yet
      const key = night + (hits ? 'hammer' : dark && (go === 'shop' || use === 'fax') ? 'beep' : ''); if (key !== told) { told = key; since = 0; beat = 0 }
      if (playing) since += dt
      if (hits && since > (beat % 4 === 3 ? 1.9 : 0.75)) { since = 0; if (++beat % 4) { swing = 0; host.sound('put', [POST[0], 1.6, POST[2]], 'street', 0.9); if (beat === 1) host.caption('(hammering in the street)') } }
      if (key.endsWith('beep') && since > 5) { since = 0; host.sound('beep', [-0.37, 1.08, -3.1], 'shop', 0.8); if (!beat++) host.caption('(the fax machine beeps)') }
      if (knocks.n !== struck) { struck = knocks.n; swing = 0 }
      swing += dt; if (on7) made?.update(dt, swing, done, host.reduced())
      // for a breath the street is the colour of tea
      if (tea < 0 && playing && night === 10 && dusk && here === 'street' && use === 'desk') { tea = 0; void look.fx('showa', host.reduced()) }
      else if (tea >= 0 && tea < 90) { tea += dt; if (tea > 2.7) { tea = 99; void look.fx('clear', host.reduced()) } }
      if (night !== 10 || !dusk) tea = -1
    },
  }
}
/** Where in the shop tonight's page lies. */
const lies = (night: number) => (night === 8 ? BY_POT : BY_FAX)
type Mate = { object: THREE.Object3D; act?(name: string): Promise<void> }
/** Still before the post is held: he has greeted you, and that is all. */
const early = (s: State) => (s.frames.find((f) => f.b === 'n7_post')?.i ?? 9) < 4
const FOOT: [number, number, number, number] = [-1.44, 10.36, -0.34, 10.86]
/** The post stands from the evening of the festival until the stall itself is there. */
const stands = (s: State) => s.night === 7 && (s.phase === 'dusk' || s.phase === 'evening') && !s.shown.includes('stall')
