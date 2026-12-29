import * as THREE from 'three/webgpu'
import type { Place } from './contracts'
import type { Built } from './places'
import { openings, snow } from './places'
import { frames } from '../engine/frame'
import type { State } from './story/engine'
import type { Piece } from './pieces/kit'
import { workroom } from './pieces/workroom'
import { farLantern, fogDoor, neighbours, timetable, tracks } from './pieces/outside'
import { lane } from './pieces/lane'
import { streetMoments } from './pieces/street-moments'
import { halt, trainBoard } from './pieces/halt'
import { passing, portraits, postLine } from './pieces/portraits'
import { stall } from './pieces/stall'
import { table } from './pieces/table'
import { signBlink } from './pieces/blink'
import { cab } from './pieces/cab'
import { fiveTeas, telling, toldCloth, toldCup, yourTurn } from './pieces/turn'
import { showa } from './pieces/showa'
import { keepShelf } from './pieces/keepshelf'
import { flowers } from './pieces/flowers'
import { persimmonBranches, stationHands } from './pieces/street-things'
import { umbrellaHandles } from './pieces/handles'
import { notices } from './pieces/notices'
import { roomWall } from './pieces/roomwall'
import { bottles, candleOut, clock, faxMachine, faxPaper, goodsTurned, register, soupNote, stockAjar, stoolRice, stoolSplit, stoolTea, tillLeaf, tillSeeds } from './pieces/shop'

/** name -> where it belongs, what draws it (names with one key share a piece) and how. */
type Def = { place: Place; key?: string; build: (s: State) => Piece; always?: boolean; variant?: (s: State) => string; /** Stands in the passage at the foot of the stairs: there also while the shop is out of view. */ passage?: true }
const defs: Record<string, Def> = {
  workroom: { place: 'shop', build: workroom, always: true, passage: true },
  workroom_shut: { place: 'shop', key: 'workroom', build: workroom, passage: true },
  workroom_open: { place: 'shop', key: 'workroom', build: workroom, passage: true },
  fax_machine: { place: 'shop', build: faxMachine, always: true },
  stop_clock: { place: 'stop', build: stationHands, always: true },
  persimmons: { place: 'street', build: persimmonBranches, always: true },
  shop_clock: { place: 'shop', build: clock, always: true },
  showa: { place: 'shop', build: showa, always: true },
  notices: { place: 'shop', build: notices, always: true },
  table: { place: 'shop', build: table, always: true },
  your_turn: { place: 'shop', build: yourTurn, always: true },
  five_teas: { place: 'shop', build: fiveTeas },
  telling: { place: 'shop', build: telling, always: true },
  told_cup: { place: 'shop', build: toldCup },
  told_cloth: { place: 'shop', build: toldCloth },
  keep_shelf: { place: 'shop', build: keepShelf, always: true },
  fax_paper: { place: 'shop', build: faxPaper },
  register: { place: 'shop', key: 'register', build: register },
  register_lit: { place: 'shop', key: 'register', build: register },
  umbrellas: { place: 'shop', build: umbrellaHandles },
  soup_note: { place: 'shop', build: soupNote },
  goods_turned: { place: 'shop', build: goodsTurned },
  stock_ajar: { place: 'shop', build: stockAjar },
  stool_rice: { place: 'shop', build: stoolRice },
  stool_split: { place: 'shop', build: stoolSplit },
  stool_tea: { place: 'shop', build: stoolTea },
  bottles: { place: 'shop', build: bottles },
  till_leaf: { place: 'shop', build: tillLeaf },
  till_seeds: { place: 'shop', build: tillSeeds },
  candle_out: { place: 'shop', build: candleOut },
  flowers_hut: { place: 'hill', build: flowers('yamabiko'), always: true },
  flowers_door: { place: 'street', build: flowers('granny'), always: true },
  flowers_feet: { place: 'bridge', build: flowers('statues'), always: true },
  neighbours: { place: 'street', build: neighbours, always: true },
  lane: { place: 'street', build: lane, always: true },
  street_moments: { place: 'street', build: streetMoments, always: true },
  room_wall: { place: 'room', build: roomWall, always: true },
  sign_blink: { place: 'shop', build: signBlink },
  cab: { place: 'street', build: cab },
  fog_door: { place: 'street', build: fogDoor },
  tracks: { place: 'bridge', build: tracks },
  far_lantern: { place: 'bridge', always: true, variant: (s) => s.night === 14 ? 'out' : 'lit', build: farLantern(() => snow) },
  halt: { place: 'hill', build: halt },
  train_board: { place: 'stop', build: trainBoard, always: true },
  portraits: { place: 'tower', build: portraits, always: true },
  passing: { place: 'tower', build: passing, always: true },
  post_line: { place: 'tower', build: postLine, always: true },
  timetable: { place: 'stop', always: true, variant: (s) => s.night === 2 ? 'notice' : 'regular', build: (s) => timetable(s.night === 2) },
  stall: { place: 'street', variant: (s) => String(s.facts.stall ?? 'oden'), build: (s) => stall(String(s.facts.stall ?? 'oden')) },
}

/** Things a night can ask for with `show NAME`. Drawn here, wired in game.ts. Each shown piece holds a point with its own name, for `look NAME`. They stand in the place they belong to, wherever the player is. */
export function makePieces(): { /** Make one more piece ready ahead of time. Returns null when all are there. */ ahead(s: State): THREE.Object3D | null; find(name: string): THREE.Object3D | undefined; shows(key: string): boolean; set(places: Built[], s: State, fresh?: boolean): void; update(dt: number, t: number, calm?: boolean): void } {
  type Up = { piece: Piece; point: THREE.Object3D; k: number; goal: number }
  const made = new Map<string, Up>(), up = new Map<string, Up>(), seen = new Set<Place>()
  const make = (key: string, d: Def, s: State) => { const piece = d.build(s), point = new THREE.Object3D(); point.position.set(...piece.look); piece.object.add(point); const it = { piece, point, k: 0, goal: 1 }; made.set(key, it); return it }
  return {
    ahead(s) { for (const [name, d] of Object.entries(defs)) { const key = (d.key ?? name) + (d.variant ? ':' + d.variant(s) : ''); if (!made.has(key)) return make(key, d, s).piece.object } return null },
    find: (name) => { for (const it of up.values()) { const o = it.piece.object.getObjectByName(name); if (o) return o } return undefined },
    shows: (key) => up.has(key) && up.get(key)!.goal > 0,
    set(places, s, jump = false) {
      const want = new Map<string, [string, Def]>(), here = new Set(places.map((b) => b.id))
      for (const name of [...Object.keys(defs).filter((n) => defs[n]!.always), ...s.shown]) { const d = defs[name]; if (d && here.has(d.place)) want.set((d.key ?? name) + (d.variant ? ':' + d.variant(s) : ''), [name, d]) }
      for (const [key, it] of up) if (!want.has(key)) { if (jump || !it.piece.small) { it.piece.object.removeFromParent(); up.delete(key) } else it.goal = 0 }
      openings.work.value = here.has('shop') ? ['workroom', 'workroom_shut', 'workroom_open'].indexOf(want.get('workroom')![0]) : openings.work.value; openings.stock.value = want.has('stock_ajar') ? 1 : 0
      for (const [key, [name, d]] of want) {
        const was = up.has(key), fresh = jump || !seen.has(d.place); let it = made.get(key)
        if (!it) it = make(key, d, s)
        it.point.name = name; it.goal = 1; if (!was) { it.k = fresh || !it.piece.small ? 1 : 0; (d.passage ? frames[d.place].group.parent!.getObjectByName('stairs')! : frames[d.place].group).add(it.piece.object); up.set(key, it) }
        it.piece.mode?.(name, fresh, s); if (it.piece.small) it.piece.object.scale.setScalar(pop(it.k))
        it.piece.object.updateMatrixWorld(true)
      }
      for (const p of here) seen.add(p)
    },
    update(dt, t, calm) {
      for (const [key, it] of up) {
        if (it.piece.small && it.k !== it.goal) { it.k = it.goal ? Math.min(1, it.k + dt * 2.6) : Math.max(0, it.k - dt * 4); it.piece.object.scale.setScalar(pop(it.k)); if (!it.k) { it.piece.object.removeFromParent(); up.delete(key); continue } }
        it.piece.update?.(dt, t, calm)
      }
    },
  }
}
/** Up, a little too far, and settled. */
const pop = (k: number) => (k >= 1 ? 1 : Math.max(0.001, 1 + 1.9 * (k - 1) ** 3 + 0.9 * (k - 1) ** 2))
