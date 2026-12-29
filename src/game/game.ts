import * as THREE from 'three/webgpu'
import { createWonder } from './wonder'
import { credits, shout } from './story/after'
import { makeParade } from './parade'
import { evenings, GLASS_SIDE, knocks } from './pieces/evenings'
import { NAILS, POST } from './pieces/post'
import { attribute, mix, mx_noise_float, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pictures, prepareTextures, sharpen, trickle } from '../engine/painted'
import { frames, indoors, PLACES, positionPlace, rebase, perPlace, worldToStreet } from '../engine/frame'
import { audio, type Mood, type Weather, type Sfx } from './audio'
import type { Actor, HandAction, Look, LookFx, Place, Settings } from './contracts'
import { createUi } from './ui'
import { asWait, handlesAsked, HOTSPOT, KINDS } from './pieces/handles'
import { CAB_WALL, intoSeat, SLEEPER } from './pieces/cab'
import { rack, REST } from './hands/handles'
import { crackersAsked, crackerWait } from './pieces/crackers'
import { withCrackers, type WithCrackers } from './hands/crackers'
import { createPad } from './pad'
import { closedExit, firstly, keyName, reading, reminder, returnKey, touched, whyShut } from './ui/guidance'
import { clearly, hidden, intoOpen, lookRound, maybe } from './seen'
import { aimAt, behind, guidancePoint, promptBelow, returnStock, screened, SHELVES, sight, STALL_POT, stockId, stockLabel } from './ui/interaction'
import { crossOff } from './hands/prepared'
import { createHands, type HandWork, type TipMore } from './hands'
import { portrait } from './portrait'
import { make as printPage } from './print'
import { hangAhead, swing } from './pieces/roomwall'
import { createLookIn } from './pieces/lookin'
import { besideProp, createBeside } from './pieces/beside'
import { readyCup } from './pieces/ready-cup'
import { doorSign, hungScarf, ivy, wornScarf } from './soft'
import { fishbowl } from './pieces/fishbowl'
import { createMeal, dishOf, lateWindow, TRAY, washed } from './pieces/table'
import { cues, edible, loadActor, type CastActor } from './cast'
import { strollers } from './passerby'
import { isSign, signHint } from './sign-hint'
import { jobSlip } from './slip'
import { markFor, overlap, SEATED, USUAL, type Stood } from './cast/marks'
import { BOX, foldedCloth, ladle, perch, PERCH } from './pieces/turn'
import { between, CHATTY, NAMES, STAYERS, wordFrom } from './cast/stay'
import { castLight } from './cast/shade'
import { offer as holdUp } from './cast/held'
import { byCandle } from './look/by-candle'
import { drape } from './cast/drape'
import { CLOTH_DOWN, createBeto } from './beto'
import { createLook } from './look'
import { saves } from './save'
import { local } from './local'
import { book } from './story/book'
import { Engine, fresh, pocketStart, POCKETS, test, type Ev, type State } from './story/engine'
import { skipTo } from './story/skip'
import { forStreet, items, roomNames, roomPerks, shelfItem, wares } from './story/items'
import { counterEnd, stairCandle } from './pieces/counter-end'
import { GARDEN_TEA, gardenTea } from './pieces/garden-tea'
import { pictureCards } from './pieces/picture-cards'
import { stairLight } from './pieces/stair-light'
import { tillDrawer } from './pieces/drawer'
import { glow, round } from './pieces/kit'
import { coldStock } from './pieces/behind'
import { bowlTag } from './pieces/shop'
import { bell } from './pieces/outside'
import { rainOn } from './wet'
import { doorState, hutLit, morning, openings, power, shelves, wareProp, wareSpots, weatherAt, type Built } from './places'
import { towerRoom } from './annex'
import { hasProp, loadProps, presentationScale, prop, propSize, propTint, servedProp, solid } from './props'
import { gameSky } from './sky'
import { HALT } from './pieces/halt'
import { makePieces } from './setpieces'
import { freeSight } from './free-sight'
import { Player } from './player'
import { passage, createWorld, next } from './world'
import { createRooms } from './rooms'
import { createCats } from './cats'
import { createScenes } from './scenes'
import { openRooms } from './rooms/floors'
import { streetGifts } from './street-gifts'
import { underfoot, wayTo } from './walk'
import { finished } from './rooms/spots'
import { shadowCard } from './rooms/cards'
import { cases } from './rooms/lost'
/** How much more light the street, the lanes and the hill get once the sun is up: red, green, blue. [0, 0, 0] is night until the bed. */
const SUNUP = [2.4, 1.75, 1.45] as const

const q = new URLSearchParams(location.search)
const v3 = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2])
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000))
/** "the candle", "your scarf": how a thing is called in the middle of a sentence. */
const the = (id: string) => { const n = items[id]!.name, low = n[0]!.toLowerCase() + n.slice(1); return /^(Your|The|Yesterday's) /.test(n) ? low : 'the ' + (/ [A-Z]/.test(n) ? n : low) }
const turnBetween = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
type Hot = { id: string; at: THREE.Vector3; reach: number; wide?: number; label: () => string | null; act: () => void; thing?: THREE.Object3D; more?: THREE.Box3; area?: THREE.Box3; blocked?: () => boolean }

export async function startGame() {
  const settings: Settings = saves.loadSettings()
  const reduced = () => settings.reducedMotion
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: q.get('backend') === 'webgl' })
  const pixels = { low: 1, medium: 1.5, high: 2 } as const
  const size = () => { renderer.setPixelRatio(q.has('dpr') ? Number(q.get('dpr')) : Math.min(devicePixelRatio, pixels[settings.quality])); renderer.setSize(innerWidth, innerHeight) }
  size(); renderer.toneMapping = THREE.NoToneMapping; await renderer.init(); document.body.prepend(renderer.domElement); prepareTextures(renderer, settings.quality === 'low')
  const canvas = renderer.domElement
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 900); scene.add(camera)
  const sky = gameSky(); scene.add(sky.object)
  const look: Look = await (createLook as (...a: unknown[]) => Promise<Look>)(renderer, scene, camera, settings), wonder = await createWonder({ renderer, scene, camera, settings })
  let softly = 1 // the music steps back while you sit at the window
  const vols = () => audio.volumes({ master: settings.master, music: settings.music * softly, sound: settings.sound, voice: settings.voice })
  /** The field of view from the settings, on top of what the shape of the window asks for. */
  const lens = () => { camera.fov = (camera.aspect < 1.4 ? 70 : 62) + settings.fov - 62; camera.updateProjectionMatrix() }
  if (settings.fov !== 62) lens()
  const ui = createUi({ settings, settle: 500, first: saves.noSettings, changed: (s) => { const wide = settings.fov; Object.assign(settings, s); saves.storeSettings(settings); vols(); size(); if (settings.fov !== wide) lens(); look.resize() }, sound: (n) => audio.play(n) })
  await loadProps()
  const pieces = makePieces()
  const player = new Player(camera), world = createWorld({ scene, camera, player, renderer })
  perPlace(propTint, (f) => (f ?? frames[here?.id ?? 'street']).tint)
  const handsHost: Parameters<typeof createHands>[0] = { camera, prop: (n) => (n === 'cloth_woven' ? rooms.cloth() : n === 'cloth_crane' ? rooms.white() : n.startsWith('beside_') ? besideProp(n) : prop(n, true)), sound: (n, o) => audio.play(n, o), tip: (t, more?: TipMore) => ui.handTip(t, more), /* lead: how far and how often go along */ settings: () => settings, light: () => look.lights, state: () => engine?.s, painting: () => tonightsPage() }
  const hands: WithCrackers = withCrackers(createHands(handsHost), handsHost)
  /** Who and what is on the page you paint tonight. */
  function tonightsPage() {
    const s = S(), here = Object.keys(s.stats).filter((k) => k.startsWith('met.')).map((k) => k.split('.')), came = here.filter((k) => +k[1]! === s.night).map((k) => k[2]!), main = engine!.cast(s.night), tonight = [...came.filter((id) => main.has(id)).reverse(), ...came.filter((id) => !main.has(id))], all = [...new Set(here.map((k) => k[2]!))]
    const ids = s.night === 14 ? ['you', ...all.filter((i) => i !== 'you')].slice(0, 14) : tonight.slice(0, 5), given: Record<string, string[]> = {}
    for (const k of Object.keys(s.stats)) { const [word, night, who, item] = k.split('.'); if (word === 'gave' && +night! === s.night) (given[who!] ??= []).push(item!) }
    return { night: s.night, hats: s.statues.filter(Boolean).length, rooms: s.rooms.length, ids, given, get who() { return Promise.all(ids.map(portrait)) } }
  }

  // ---- the world -------------------------------------------------------------------------------------------
  const forTheStreet = streetGifts()
  const cats = createCats({ camera, player, reduced, state: () => engine?.s ?? null, save: () => on({ e: 'save' }), say: (text) => ui.toast('note', text), sound: (n, at, gain) => audio.play(n, { at, in: 'street', gain }) })
  /** What the jukebox, the big aquarium and the kotatsu do when they are used. */
  const scenes = createScenes({ camera, player, cats, reduced, state: () => engine?.s ?? null, here: () => here?.id, loose: () => dressed.get('shop')?.group, people: () => [...actors.values(), ...leaving].filter((a) => stood.get(a) === 'shop'), save: () => on({ e: 'save' }), say: (text) => ui.toast('note', text), sound: (n, at, gain) => audio.play(n, { at, in: 'shop', gain }) })
  /** The mustard, the chopsticks and the paper bags: put down next to what a guest has. */
  const beside = createBeside({ engine: () => engine, shop: () => frames.shop.group, guest: (who) => actors.get(who), reduced, put: () => { audio.play('put'); refresh(); wake() }, hands: () => refresh(), eye: () => camera.position })
  let here: Built | null = null, hots: Hot[] = [], extras = new THREE.Group(), focus: Hot | null = null
  /** What stands loose in each place, what can be touched there, and what that was built from. */
  const dressed = new Map<Place, { group: THREE.Group; hots: Hot[]; key: string }>()
  const actors = new Map<string, Actor>(), leaving = new Set<Actor>(), stood = new Map<Actor, Place>()
  /** Somebody goes to stand in a place, in its own coordinates. */
  const into = (a: Actor, p: Place) => { stood.set(a, p); a.object.userData.night = S().night; a.object.userData.ground = (x: number, z: number) => world.built.get(p)?.ground.height?.(x, z) ?? 0; a.object.userData.seats = seats.flatMap((s) => (s.startsWith(p + '.') ? [world.built.get(p)?.stands[s.slice(p.length + 1)] ?? []] : [])); frames[p].group.add(a.object); world.moved(a.object) }
  const near = (a: Actor) => stood.get(a) === here?.id
  /** Where somebody's voice comes from. */
  // sounds are placed in street coordinates, the frame all places share, so every place that is added is heard in the right spot
  const mouth = (a?: Actor) => { const p = a && stood.get(a); if (!p) return {}; const { x, y, z } = a.object.position; return { at: new THREE.Vector3(x, y + a.headHeight, z).applyMatrix4(frames[p].toStreet), in: 'street' as const } }
  const ear = { matrixWorld: new THREE.Matrix4() }
  const gone = (a: Actor) => { stood.delete(a); a.object.removeFromParent(); a.dispose() }
  let engine: Engine | null = null, run = 0, playing = false, busy = false, wake: () => void = () => {}
  let travelling = false, paused = false, job: HandAction | undefined, watched = false /* one of the three jobs is going by itself: a press ends it */
  const remind = reminder()
  const tries = local.counts('yonaka-tries')
  const S = () => engine!.s
  const rainy = (w: string) => ['rain', 'showers', 'storm', 'drizzle'].includes(w)
  const skyFor = (phase: string) => (phase === 'dawn' ? 'dawn' : phase === 'dusk' || phase === 'evening' ? 'dusk' : 'night')

  /** Jump to a place: a start, a loaded game, a morning. Walking there goes through crossing(). */
  async function show(place: Place, at?: [number, number, number]) {
    await world.tower(openRooms(S().rooms)); const b = await world.load(place)
    for (const a of [...actors.values(), ...leaving, ...callers.keys()]) gone(a); actors.clear(); leaving.clear(); callers.clear()
    paradeCard.hide(); lookIn.stop(); here = b; world.jump(place, at); jumped = true; mood()
    await dress(); await people(); rooms.enter(place); wonder.enter(b, engine?.s)
  }
  let jumped = true
  /** The tower sounds like the bedroom beside it. */
  const heard = (p: Place) => (p === 'tower' ? 'room' : p)
  function mood() {
    if (!here || !engine) return
    const s = S(), open = weatherAt(here.id, s)
    const early = daybreak(); look.grade(early ? 'dawn' : s.phase, early ? 'clear' : open, 2); sky.set(early ? 'dawn' : skyFor(s.phase)); audio.place(heard(here.id)); rooms.enter(here.id); audio.weather((early ? 'clear' : open) as Weather); audio.night(s.night); audio.mood(s.mood as Mood); showers()
  }
  /** On the last night it gets light on the hill, before the story calls it morning. */
  let upstairs = 0, deep = 0
  const daybreak = () => { const s = S(); return s.night === 14 && s.place === 'hill' && s.phase === 'break' && s.people.some((p) => p.who === 'kasa') }
  const showers = (dt = jumped ? Infinity : 0) => rainOn(world.built.values(), (p) => !daybreak() && rainy(weatherAt(p, S())), dt)
  /** The player has walked over a threshold. First only the ground under everything changes its name; then the story hears of it. */
  function crossing() {
    if (!here || !engine || film || titleView) return
    const to = world.over()
    if (to) {
      if (player.seat) player.seat = null
      here = world.built.get(to)!; world.cross(to); adopt(); wonder.enter(here, S(), true)
      rooms.enter(to); if (playing) { audio.place(heard(to)); audio.weather((daybreak() ? 'clear' : weatherAt(to, S())) as Weather) }
    }
    // the shop is reached at the foot of the stairs, not up on the landing
    if (playing && !travelling && S().place !== here.id && !(here.id === 'shop' && player.level > 0.5)) arrive(here.id)
  }
  function arrive(to: Place) {
    travelling = true; S().shown = S().shown.filter((x) => x !== 'seated'); engine!.arrive(to); travelling = false
    mood(); void dress(); void people(); refresh(); wake()
  }
  /** May the player go that way now? Only when the story has let go of them for a moment. */
  const wayOpen = () => engine!.wait.k === 'go' && !doorway && !film
  function ways(dt: number) {
    if (!here || !engine) return
    const open = playing && (wayOpen() || S().place !== here.id)
    world.shut((w) => !open || (w.id === 'door' && doorState.value < 0.55) || (w.id === 'stairs' && S().shown.some((x) => x.startsWith('workroom'))))
    // the shop door runs in front of whoever comes up to it
    const f = world.feet(), mine = open && Math.abs(f.x - 0.35) < 1.5 && Math.abs(f.z - 2.6) < 1.75 && f.y < 1
    let theirs = false; for (const [a, p] of stood) { if (p !== 'shop' && p !== 'street') continue; const o = a.object.position, z = p === 'shop' ? o.z : o.z + 1, x = p === 'shop' ? o.x : o.x - 0.35; if (a.object.visible && passing.has(a) && Math.abs(x) < 1.3 && Math.abs(z - 3.6) < 1.35) theirs = true }
    const goal = mine || theirs || openFor > 0 ? 1 : 0; openFor = Math.max(0, openFor - dt)
    if (playing && !!goal !== opened) audio.play(goal ? 'door' : 'doorClose', { gain: 0.6, at: [0, 1.2, 3.6], in: 'shop' }); opened = !!goal
    doorState.value += (goal - doorState.value) * (1 - Math.exp(-dt * 7))
    const push = player.pushing; if (!push || push.time < 0.15 || open || !playing || busy || speaking || ui.modal) return
    const w = engine.wait; if (w.k === 'say' || w.k === 'ask' || w.k === 'fx' || w.k === 'timer') return
    if (w.k === 'statues' && S().statues.filter(Boolean).length >= 5) { engine.leaveStatues(); wake(); return }
    if (against?.w === w) against.at.copy(player.pos); else against = { w, at: player.pos.clone(), said: false }
  }
  let openFor = 0, opened = false
  /** The shut way one has just walked into. Why it is shut stands on the screen until one steps away, each time (aim). */
  let against: { w: unknown; at: THREE.Vector3; said: boolean } | null = null
  const passing = new Set<Actor>()
  /** On an exit the story does not allow yet. It may be a flight of stairs or a path as well as a door, so it does not say closed. */
  const doors = new WeakSet<Hot>()
  /** A way out that is shut just now. It is known by itself, not by what it says. */
  const barred = (h: Hot | null | undefined) => !!h && doors.has(h) && engine!.wait.k !== 'go' && h.label() !== null
  /** Why one does not leave now, in the clerk's own words. */
  function notYet() {
    const w = asWait(engine!, 'want').wait
    if (w.k === 'want' || w.k === 'talk') return 'Somebody’s still waiting'
    if (w.k === 'statues') return 'There are hats left'
    if (w.k === 'use' && w.text) return firstly(w.text)
    if (w.k === 'end') return 'That’s all for tonight'
    return w.k === 'prep' ? 'First the list by the steamed buns' : 'I’m not done here yet'
  }
  function explain(id: string) {
    let why = closedExit(S(), asWait(engine!, 'want').wait, id)
    if (why && S().phase === 'dawn' && here?.id === 'room') why = engine!.wait.k === 'end' ? 'That’s all for tonight.' : 'There’s still the page to paint.' // the general line sends people upstairs, and here they are
    if (why) { if (!barred(focus)) ui.toast('note', why); on({ e: 'save' }) } // told once: the prompt on the door says it already
  }
  /** Goods, bought things and everything the player can touch in this place. */
  async function dress() {
    if (!here || !engine) return
    { const f = S().facts; if (f.seeds_to && f.seeds_night === undefined) f.seeds_night = S().night } // from then on they grow (pieces/flowers.ts)
    for (const b of world.built.values()) { const key = madeOf(b.id); if (b === here || dressed.get(b.id)?.key !== key) dressPlace(b, key) }
    pieces.set([...world.built.values()], S(), jumped); jumped = false; adopt()
  }
  /** The pot, and the flask that stands beside it on night 8: whichever of the two one looks at. */
  const POT = new THREE.Box3(new THREE.Vector3(-2, 0.9, -1.95), new THREE.Vector3(-0.6, 1.4, -1.25))
  /** The bench by the window with its cushion and pillows (tools/blender/scenes/game_shop.py, window_seat). */
  const BENCH = new THREE.Box3(new THREE.Vector3(1.93, 0, 2.88), new THREE.Vector3(4.07, 0.84, 3.53))
  /** What there is to touch is what stands in the place the player is in. */
  function adopt() { const d = dressed.get(here!.id); hots = d?.hots ?? []; extras = d?.group ?? new THREE.Group(); focus = null; visits++ }
  /** Everything that decides what stands loose in a place. Only when this changes is it built again. */
  function madeOf(p: Place) {
    const s = S(), w = engine!.wait, shown = s.shown.filter((x) => x !== 'seated'), go = w.k === 'go' ? w.place : '', use = w.k === 'use' ? w.spot : ''
    return JSON.stringify(p === 'shop' ? [s.owned, shown, s.rooms, s.prep, s.phase, s.night, s.facts['tea_' + s.night], laid.length] : p === 'room' ? [s.night, s.phase === 'dusk', s.bag.includes('scarf'), s.facts.scarf_given] : p === 'street' ? [s.rooms, shown, s.phase, s.night, go] : p === 'bridge' ? [s.statues, use === 'ivy', s.facts.ivy_test] : p === 'stop' ? [shown, use] : 0)
  }
  const begins = evenings({ umbrella: openUmbrella, sound: (n, at, p, gain) => audio.play(n, { at, in: p, gain }), caption: (text) => ui.caption(text), reduced: () => reduced() })
  function dressPlace(b: Built, key: string) {
    begins.spots(b, S())
    dressed.get(b.id)?.group.removeFromParent(); extras = new THREE.Group(); extras.name = 'loose ' + b.id; frames[b.id].group.add(extras); hots = []; dressed.set(b.id, { group: extras, hots, key }); world.loose[b.id] = [extras]; dressing = b
    if (b.id === 'street') b.spots.bicycle ??= [-2.1, 0.95, 3.35]
    const s = S(), spot = (id: string) => v3(b.spots[id]!)
    const hot = (h: Hot) => hots.push(h)
    // the story's own places: a hot point exists for each, and only speaks up when it is wanted
    for (const id of Object.keys(b.spots)) hot({ id: 'spot:' + id, at: b.id === 'bridge' && id === 'water' ? new THREE.Vector3(0, 0.75, 0.2) : spot(id), reach: 3, wide: b.id === 'bridge' && id === 'water' ? 6 : 1.5 /* on the bridge the place counts, not what one looks at */, ...hiddenFrom(b.id, id, spot(id)), ...(b.id === 'shop' && id === 'seat' ? { area: BENCH } : b.id === 'shop' && id === 'broth' ? { area: POT } : {}), label: () => { const w = engine!.wait; return w.k === 'use' && (w.spot === id || (w.spot === 'bed' && id === 'desk')) ? w.text : null }, act: () => { if (id === 'door') fogSide = besideDoor(); if (b.id !== 'street' || S().fx !== 'fog') audio.play(USE[id] ?? 'pick'); else if (id === 'door') audio.play('latch'); void useSpot(id) } })
    const take = (id: string) => {
      if (!engine!.selling) return
      const notice = engine!.pickup(id)
      if (notice) { ui.toast('item', notice); ui.pockets() }
      audio.play('pick'); refresh()
    }
    if (b.id === 'shop') {
      const counts: Record<string, number> = {}
      for (const [id, it] of Object.entries(items)) {
        const f = it.from; if (!f || !shelves[f]) continue
        const i = (counts[f] = (counts[f] ?? -1) + 1), g = prop(it.model ?? id), p = shelves[f](i), h = propSize(it.model ?? id)
        const k = presentationScale(it.model ?? id); g.scale.setScalar(k); g.position.set(...p)
        g.rotation.y = f === 'chilled' ? -Math.PI / 2 : f === 'fridge' ? Math.PI / 2 : f === 'rack' ? Math.PI : i % 8 < 4 ? Math.PI : 0
        if (f === 'stand') g.quaternion.setFromAxisAngle(new THREE.Vector3(p[2] - 3.19, 0, 1.25 - p[0]).normalize(), 0.14).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.1)) // in the basket, leaning outwards
        const flat = id === 'gloves' || id === 'batteries'; if (flat) { g.rotation.order = 'YXZ'; g.rotation.x = -Math.PI / 2; g.position.y += 0.024 * k; g.position.x += Math.sin(g.rotation.y) * 0.08 * k; g.position.z += Math.cos(g.rotation.y) * 0.08 * k } // mittens lie down, and the batteries, or their blank back stands in front of whoever sits by the window
        extras.add(g)
        hot({ id: 'take:' + id, at: v3(p).add(new THREE.Vector3(0, flat ? 0.03 : (h.y * k) / 2, 0)), reach: 2.3, thing: g, ...(f === 'chilled' || f === 'fridge' ? { more: new THREE.Box3(new THREE.Vector3(f === 'fridge' ? -0.18 : 0.06, -h.y * k * 0.5, -0.15), new THREE.Vector3(f === 'fridge' ? -0.06 : 0.24, h.y * k * 0.5 + 0.05, 0.15)) } : {}), label: () => stockLabel(engine!, id, the(id), settings.keys), act: () => take(id) })
      }
      extras.add(coldStock()) // more of the same at the back of the cold shelves, only to look at
      const cook = (id: string, at: [number, number, number], label: string, a: HandAction, need?: string, reach = 2.4) => hot({ id, at: v3(at), reach, wide: 1.3, label: () => !engine!.selling || (need && !S().bag.includes(need)) || S().bag.includes(id + '_cup') /* one cup at a time */ ? null : label, act: () => void make(a, need) })
      cook('oden', [-1.3, 1.02, -1.6], 'Ladle some oden', 'oden'); cook('rice', [-1.0, 1.05, -3.1], 'Shape an onigiri', 'rice'); cook('coffee', [0.65, 1.2, -3.1], 'Pour a coffee', 'coffee'); cook('tea', [2.6, 1.1, -3.1], 'Pour a cup of tea', 'tea'); cook('micro', [1.95, 1.15, -3.1], 'Heat the bento', 'micro', 'bento', 1.7)
      if (s.night !== 10) extras.add(bowlTag(s.prep.includes('broth'))) // in 1978 the prices are other ones (pieces/showa.ts)
      // six kinds in six corners, so the pot has something in it: a place for each piece [x, y, z, turn], none through another, a wall or the ladle
      const pot: [string, number, number[][]][] = [
        ['oden_daikon', 0.082, [[-1.58, 0.971, -1.653, 4.19], [-1.457, 0.973, -1.742, 0.4]]], ['oden_egg', 0.11, [[-1.35, 0.947, -1.662, 0.13], [-1.238, 0.948, -1.749, 0.4]]],
        ['oden_konnyaku', 0.11, [[-1.126, 0.966, -1.643, 0.26], [-1.035, 0.967, -1.76, 0.4]]], ['oden_chikuwa', 0.11, [[-1.56, 0.968, -1.472, 0.39], [-1.472, 0.968, -1.552, 0.4]]],
        ['oden_mochi', 0.106, [[-1.343, 0.95, -1.481, 0.52], [-1.256, 0.951, -1.546, 1.97]]], ['oden_kombu', 0.15, [[-1.107, 0.966, -1.538, 0.65], [-1.059, 0.965, -1.462, 0.4]]]]
      for (const [n, size, at] of pot) for (const [x, y, z, turn] of at) { const g = prop(n), h = propSize(n), flat = n === 'oden_kombu'; g.scale.setScalar(size / Math.max(h.x, h.y, h.z)); g.position.set(x!, y!, z!); g.rotation.set(flat ? 0.1 : 0.18, turn!, flat ? 0 : 0.12); g.userData.pot = true; extras.add(g) }
      hot({ id: 'hot', at: new THREE.Vector3(2.4, 1.2, -1.6), reach: 2.4, wide: 1.2, label: () => stockLabel(engine!, 'nikuman', 'the steamed bun', settings.keys), act: () => take('nikuman') })
      if (s.rooms.includes('garden') && !s.facts['tea_' + s.night]) { const g = gardenTea(); extras.add(g); hot({ id: 'herb', at: v3(GARDEN_TEA).setY(1), reach: 2.2, thing: g, label: () => engine!.selling ? 'Take the garden tea' : null, act: () => { S().facts['tea_' + S().night] = true; engine!.gain('herb_tea'); on({ e: 'save' }); audio.play('cup'); labels(); refresh(); void dress() } }) }
      extras.add((drawer ??= tillDrawer()).object)
      for (const id of s.owned) if (wares[id] && !forStreet(id)) { const g = id === 'fishbowl' ? bowl() : wareProp(id); extras.add(g) }
      if (s.shown.includes('stool') && hasProp('stool')) { const g = prop('stool'); g.position.set(...b.spots.stool!).setY(0); extras.add(g) }
      if (s.shown.includes('umbrellas')) { // left behind where one leaves them: against the stand and the wall by the door, and one open on the floor to dry. The way in stays free
        for (const [name, x, z, towards, tilt, turn] of [['red', 0.93, 3.06, 0.15, 0.36, 0.4], ['blue', 1.06, 2.9, 0.5, 0.33, 1.9], ['old', 1.36, 2.88, -0.25, 0.33, 3.1], ['red', 1.62, 2.98, -1.1, 0.36, 2.2], ['blue', 1.76, 3.12, -0.1, 0.34, 5], ['old', -0.88, 3.1, -0.2, 0.36, 0.9]] as const) {
          const g = prop('umbrella_' + name); g.position.set(x, 0.008, z); g.quaternion.setFromAxisAngle(W.set(Math.cos(towards), 0, -Math.sin(towards)), tilt).multiply(new THREE.Quaternion().setFromAxisAngle(UP, turn)); extras.add(g)
        }
        const g = openUmbrella(); g.position.set(-1.85, 0, 2.42); g.rotation.y = 0.5; extras.add(g)
        hot({ id: HOTSPOT, at: new THREE.Vector3(1.25, 0.8, 3.16), reach: 2.6, wide: 1.5, label: () => (handlesAsked(engine!.wait) ? 'Look at the handles' : null), act: () => void handles() })
      }
      // six cold statues: in at the door, up to the counter, and round to go out again, drying on the way
      if (s.shown.includes('footprints')) extras.add(footprints(walked([[0.08, 2.58], [-0.12, 2], [0.02, 1.2], [-0.06, 0.52], [0.24, 0.2], [0.52, 0.5], [0.5, 1.5]], 8, 0.47, 0.085), 'stone', () => 0.022))
      else if (s.prep.includes('floor') && s.phase === 'two') extras.add(footprints(walked([[-0.02, 2.55], [0.14, 1.8], [-0.1, 0.9], [0.06, 0]], 6, 0.45, 0.07), 'wet', () => 0.022, 0.8))
      for (const d of laid) if (d.place === b.id) { const g = prop(d.name); g.position.copy(d.at); g.rotation.y = 0.5; if (/towel|blanket/.test(d.name)) g.scale.set(...CLOTH_DOWN); else g.scale.setScalar(0.8); extras.add(g) }
      turned = s.phase === 'evening' || (s.phase === 'two' && s.night !== 7) ? Math.PI : 0; // on the night of the stall the shop itself stays shut at two
      const hanging = engine?.wait.k === 'use' && engine.wait.spot === 'backsoon'
      if (s.phase === 'dusk') (sign.userData.say as (s: string) => void)('sign'); else if (!turned && !hanging) (sign.userData.say as (s: string) => void)('backsoon'); extras.add(sign) // also after a reload
      hot({ id: 'spot:slip', at: SLIP, get reach() { return about > 4 ? 4.2 : 3.4 } /* from both sides of the counter, also from the middle of it, or after a look round */, wide: 2.8 /* also seen from the foot of the stairs */, area: new THREE.Box3(new THREE.Vector3(2.68, 0.88, -1.95), new THREE.Vector3(3.22, 1.12, -1.22)) /* this end of the counter is all list, not buns */, label: () => (engine!.wait.k === 'prep' && !slipRead && !busy ? 'Read what’s to be done' : null), act: () => { slipRead = true; audio.play('page'); wake() } })
      hot({ id: 'rest', at: new THREE.Vector3(3.0, 0.8, 3.15), reach: 2.6, wide: 1.4, area: BENCH, label: () => (seatFree() ? 'Sit down' : null), act: () => sit(true) })
      exit('door', [0, 1.2, 3.4], 'street'); exit('stairs', [4.0, 1.3, -3.3], 'room')
      if (openRooms(s.rooms).length) hot({ id: 'exit:tower', at: new THREE.Vector3(-0.02, 4.3, -2.98), reach: 2.4, wide: 1.6, label: () => (engine!.wait.k === 'go' ? 'Climb the tower' : null), act: () => void walkTo('tower') })
    }
    if (b.id === 'room') {
      if (s.night === 1 && !s.bag.includes('scarf') && !s.facts.scarf_given) { const g = hungScarf(); g.position.set(2.125, 1.53, 0.91); g.rotation.y = -Math.PI / 2; extras.add(g) }
      exit('door', [0, 1.1, 1.75], 'shop')
      hot({ id: 'bed', at: spot('bed'), reach: 3, wide: 1.5, label: () => (bedtime ? 'Get into bed' : null), act: () => bedtime?.() })
      // your own things: one short thought each. Nothing counts them, and they keep quiet where the story wants something
      const mine: [string, [number, number, number], string, string, boolean?][] = [
        ['apron', [2.0, 1.12, 0.91], 'Straighten the apron', 'The spare. Somebody has mended it in blue.', s.night > 1], ['photo', [-2.0, 0.88, 0.93], 'Look at the photograph', 'The shop, years ago. It had fewer floors.'],
        ['prints', [-1.2, 1.35, -1.76], 'Look at the prints', 'None of them hangs straight. I’ve tried.', s.night > 1], ['lamp', [1.38, 0.35, -1.38], 'Look at the lamp', 'No switch. I’ve looked.', !(s.night === 5 && begins.unlit('room', s))],
        ['cranes', [1.93, 1.4, -1.5], 'Look at the cranes', 'You need a thousand for a wish. It’s a start.'], ['plant', [1.05, 0.93, -1.71], 'Look at the plant', 'I haven’t watered it once. It’s doing well.'],
      ]
      if (s.night === 5 && begins.unlit('room', s)) hot({ id: 'light', at: new THREE.Vector3(1.38, 0.35, -1.38), reach: 2.4, wide: 1.2, label: () => (begins.unlit('room', S()) ? 'Light the lamp' : null), act: () => { S().facts['lamp_' + S().night] = true; audio.play('match'); on({ e: 'save' }); refresh() } })
      const quiet = (at: THREE.Vector3) => { const w = engine!.wait, p = w.k === 'use' && b.spots[w.spot]; return !!bedtime || (!!p && at.distanceTo(v3(p)) < 1) }
      for (const [id, p, verb, thought, there = true] of mine) if (there) { const at = v3(p); hot({ id: 'mine:' + id, at, reach: 1.7, wide: 0.8, label: () => (quiet(at) ? null : verb), act: () => { if (id === 'apron') { swing.value = reduced() ? 0 : 1; audio.play('cloth') } ui.toast('note', thought) } }) }
    }
    if (b.id === 'street') {
      exit('door', [0.35, 1.3, 2.2], 'shop'); fogWall(b); cabWall(b); exit('left', b.spots.left!, 'bridge'); exit('right', b.spots.right!, 'stop'); exit('up', b.spots.up!, 'hill')
      tower(s)
      // night 1 and night 4: somebody has gone on ahead, toward the bridge
      if (s.phase === 'break' && (s.night === 1 || s.night === 4) && engine!.wait.k === 'go' && engine!.wait.place === 'bridge') {
        const lie = (_x: number, z: number) => (z < 4.5 ? 0.08 : 0) + 0.014
        if (s.night === 1) extras.add(footprints(walked([[0.1, 4.75], [-1.3, 5.85], [-3.1, 6.3], [-4.9, 7.6], [-6.6, 8.3]], 9, 0.62, 0.09), 'wet', lie, 1.1)) // the child
        else for (const [lane, late] of [[1, 0], [-1, 0.33]] as const) // two people side by side, out of step, whose paths cross once
          extras.add(footprints(walked([[0.1, 5.3], [-1.5, 5.95], [-3.3, 6.75], [-5.1, 7.75], [-6.7, 8.45]].map(([x, z], i) => { const d = lane * 0.4 * Math.cos((i * Math.PI) / 4); return [x! + d * 0.5, z! + d * 0.87] as const }), 9, 0.7, 0.095, late), 'snow', lie))
      }
      if (s.shown.includes('stall')) for (const [i, n] of ['oden_egg', 'dango', 'nikuman', 'mask_paper', 'tea_cup', 'candle'].entries()) hot({ id: 'take:' + n, at: new THREE.Vector3(-2.4 + i * 0.34, 0.95, 4.7), reach: 2.6, wide: 0.8, label: () => stockLabel(engine!, n, the(n), settings.keys), act: () => take(n) })
    }
    if (b.id === 'tower') exit('door', [2.18, 1.1, -0.98], 'shop')
    if (b.id === 'bridge' || b.id === 'hill' || b.id === 'stop') exit('back', b.spots.back!, 'street')
    if (b.id === 'bridge') statues(s)
    // the forest gate across the bridge: its steps are only to look at, and they say so
    if (b.id === 'bridge') hot({ id: 'forest', at: new THREE.Vector3(0, 1.35, -7), reach: 3.2, wide: 3, label: () => 'Look up the steps', act: () => { const w = engine!.wait; void speak('_', w.k === 'go' && w.place === 'hill' ? 'Nobody on the forest steps. The lanterns are going over the other hill, behind the shop.' : 'The forest steps. Moss on every one of them, and nobody’s footprints.').then(() => wake()) } })
    if (b.id === 'hill') hot({ id: 'bell', at: new THREE.Vector3(0, 2.08, -4.6), reach: 3.1, wide: 1.8, label: () => { const w = engine!.wait; return w.k === 'go' || (w.k === 'use' && w.spot !== 'shrine') ? 'Pull the rope' : null }, act: () => { bell.pull(); audio.play('bell') } })
    extras.updateMatrixWorld(true)
  }
  let dressing: Built
  /** Night 3: the door in the road stands in the way like a door, and has two sides. */
  const FOG_DOOR: [number, number, number, number] = [1.15, 9.3, 2.35, 9.8]; let fogSide = 0
  const besideDoor = () => Math.sign((player.pos.x - 1.75) * 0.267 + (player.pos.z - 9.55) * 0.964)
  /** Night 10: the taxi at the kerb. Nobody walks through it, and whoever sleeps in it has a place there. */
  function cabWall(b: Built) { b.stands.cab = SLEEPER; const all = b.ground.solid, i = all.indexOf(CAB_WALL), on = S().shown.includes('cab'); if (on && i < 0) all.push(CAB_WALL); else if (!on && i >= 0) all.splice(i, 1) }
  function fogWall(b: Built) { const all = b.ground.solid, i = all.indexOf(FOG_DOOR), on = S().shown.includes('fog_door'); if (on && i < 0) all.push(FOG_DOOR); else if (!on && i >= 0) all.splice(i, 1) }
  /** The stool is looked at from the customers' side, not over the pot. The far side of the door in the fog is not touched from the near one. */
  function hiddenFrom(p: Place, id: string, at: THREE.Vector3): { blocked?: () => boolean } {
    if (p === 'shop' && id === 'stool') return { blocked: () => (player.pos.z < -1.5 && player.pos.x > -2.5) || !world.sees(at) }
    if (p === 'street' && id === 'door') return { blocked: () => S().facts.fogdoor === 'around' && besideDoor() === fogSide }
    return {}
  }
  /** Rooms that have grown so far, stuck on the leaning tower. */
  function tower(s: State) { for (const r of s.rooms) extras.add(towerRoom(r)) }

  const JIZO: [number, number, number][] = [-1.7, -2.45, -3.2, -3.95, -4.7, -5.35].map((x, i) => [x, i === 5 ? 0.5 : 0.75, 4.2])
  function statues(s: State) {
    const grown = (engine!.wait.k === 'use' && engine!.wait.spot === 'ivy') || !!s.facts.ivy_test
    JIZO.forEach((p, i) => {
      if (grown) { const g = ivy(i === 5 ? 0.3 : 0.46, i + 1); g.position.set(p[0], 0.04, p[2]); extras.add(g) }
      const had = s.statues[i], small = i === 5
      if (had) { const g = had === 'scarf' ? wornScarf(0.128) : prop(`jizo_hat_${s.statues.slice(0, i + 1).filter((x) => x === 'hat').length}`); g.position.set(p[0], had === 'scarf' ? p[1] - (small ? 0.2 : 0.28) : p[1] - 0.09, p[2]); if (small) g.scale.setScalar(0.72); extras.add(g) }
      hots.push({ id: 'statue' + i, at: new THREE.Vector3(p[0], p[1] - 0.1, p[2]), reach: 2.6, label: () => {
        if (engine!.wait.k !== 'statues') return null
        if (S().statues[i]) return S().statues[i] === 'hat' ? 'Take the hat back' : 'Take the scarf back'
        return inHand() === 'scarf' ? 'Give your scarf' : S().bag.includes('hat_bundle') ? 'Put a hat on' : null
      }, act: () => {
        const e = engine!, held = inHand()
        if (e.s.statues[i]) { audio.play(e.s.statues[i] === 'hat' ? 'hat' : 'cloth'); e.uncover(i) }
        else if (e.cover(i, held === 'scarf' ? 'scarf' : 'hat')) audio.play(held === 'scarf' ? 'cloth' : 'hat'); else { audio.play('stone'); return }
        refresh(); void dress(); if (e.s.statues.every(Boolean)) { const n = run; void wait(1.4).then(() => { if (n === run && e.wait.k === 'statues' && e.s.statues.every(Boolean)) { e.leaveStatues(); wake() } }) }
      } })
    })
    hots.push({ id: 'leave', at: v3(dressing.spots.back!), reach: 3, wide: 2, label: () => (engine!.wait.k === 'statues' && S().statues.filter(Boolean).length >= 5 ? 'Go home' : null), act: () => { engine!.leaveStatues(); wake() } })
  }
  /** What it says on the way out. Never where to go, only what is there. */
  const WAYS: Partial<Record<string, string>> = { 'shop street': 'Go out', 'shop room': 'Go up', 'room shop': 'Go down', 'street shop': 'Go in', 'hill street': 'Go down', 'street bridge': 'Bridge', 'street stop': 'Railway stop', 'street hill': 'Hill' }
  /** Every way out is simply walked. The point is there for whoever plays with keys only: E walks the way for them. */
  function exit(id: string, at: readonly number[], to: Place) {
    const from = dressing.id
    const gate = passage(from, to)!.id
    const way: Hot = { id: 'exit:' + id, at: v3(at), reach: 3.2, wide: 2.2, label: () => {
      const w = engine!.wait
      if (w.k === 'go') return next(from, w.place) === to ? WAYS[from + ' ' + to] ?? 'Go back' : null
      if ((w.k === 'use' && (w.spot === id || (id === 'door' && ['sign', 'backsoon'].includes(w.spot)))) ||
          (w.k === 'statues' && S().statues.filter(Boolean).length >= 5)) return null
      return notYet()
    }, act: () => { const w = engine!.wait; if (wayOpen()) void walkTo(to); else if (w.k === 'use' && reading(w)) void useSpot(w.spot); else explain(gate) } }
    doors.add(way); hots.push(way)
  }
  async function walkTo(to: Place) {
    if (travelling || player.following || !wayOpen()) return
    const route = world.route(to); if (!route.length) return
    if (player.seat) { player.seat = null; S().shown = S().shown.filter((x) => x !== 'seated') } // up first
    busy = true; ui.prompt(null); const n = run
    if (![here!.id, to].some((p) => p === 'room' || p === 'tower') && (here!.id === 'shop' || to === 'shop')) openFor = 3
    await new Promise<void>((done) => player.follow(route, done)); if (n === run) busy = false
  }
  /** The one journey that is not a walk: the night train to the hill. */
  async function travel(to: Place) {
    if (travelling) return
    travelling = true; busy = true; const n = run; audio.step(); ui.prompt(null)
    await ui.wipe(true); if (n !== run) return
    engine!.s.shown = engine!.s.shown.filter((x) => x !== 'seated')
    engine!.arrive(to) // runs the story up to the next stop, so who stands there is known before the picture opens
    const off = to === 'hill' ? HALT : null; await show(to, off ? [off.off[0], off.off[1], 0.12] : undefined); if (n !== run) return
    if (off) player.level = off.top // on the planks, with the train behind you
    refresh(); await ui.wipe(false); travelling = false; busy = false; wake()
  }
  const sign = await doorSign(); let turned = 0
  // while it still says closed, some lamplight falls on it
  const lure = uniform(0), lamplight = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), glow(vec3(0.6, 0.36, 0.13).mul(round()).mul(lure))); lamplight.visible = false; const candle = stairCandle(); const cards = pictureCards(), below = stairLight(); world.stairs.add(below.object); frames.shop.group.add(lamplight, counterEnd(), candle.object, cards.object)
  /** What there is to do before opening, in the last clerk's hand, on the open end of the counter. It waits there until you read it. */
  const slip = jobSlip(), SLIP = new THREE.Vector3(3.08, 0.968, -1.42) /* clear of the plant; the goldfish bowl, when you have one, stands on a corner of it */; slip.object.position.copy(SLIP); slip.object.visible = false; frames.shop.group.add(slip.object)
  /** It has been picked up. `about`: how long somebody has been in the shop with it lying there. */
  let slipRead = false, about = 0
  const slipLies = () => { const s = S(); return !slipRead && s.phase === 'dusk' && !s.prep.length && !!book.blocks['n' + s.night]?.some((b) => b.t === 'prep') }
  /** Later evenings, while the sign still says closed: now and then somebody goes by outside, and sometimes stands a while. */
  const passerby = strollers({ load: loadActor, ready: (o) => prepare(o), busy: () => new Set([...engine!.cast(S().night), ...actors.keys(), ...S().people.map((p) => p.who)]), eye: (a) => { const turn = frames.shop.turn; if (!turn) return camera.position; a.object.getWorldPosition(W); return seenFrom.copy(camera.position).sub(W).applyAxisAngle(UP, -turn).add(W) } }), signs = signHint(); frames.shop.group.add(passerby.object)
  /** The sign hangs at the height of the eyes: one stops short of it, or it is all one sees. Never put down on top of the player. */
  const signBox: [number, number, number, number] = [-0.6, 3.2, -0.12, 3.58]
  function keepOff(x: number) {
    if (here?.id !== 'shop') return
    signBox[0] = x - 0.22; signBox[2] = x + 0.22
    const solid = player.ground.solid, i = solid.indexOf(signBox), p = player.pos
    const on = p.x > signBox[0] - 0.24 && p.x < signBox[2] + 0.24 && p.z > signBox[1] - 0.24
    if (!on && i < 0) solid.push(signBox); else if (on && i >= 0 && p.z > 3.22) solid.splice(i, 1)
  }
  let glass: THREE.Group | undefined, drawer: ReturnType<typeof tillDrawer> | undefined, drawerOpen = 0, closing = false // the night on which it was left open
  const bowl = () => { if (!glass) { glass = fishbowl(); const [at, turn] = wareSpots.fishbowl!; glass.position.set(...at); glass.rotation.y = turn } return glass }
  const USE: Record<string, Sfx> = { sign: 'sign', backsoon: 'sign', hook: 'cloth', desk: 'page', ivy: 'leaf', till: 'till', locker: 'door', postbox: 'put', board: 'page', fax: 'beep', light: 'match', clock: 'put', stockroom: 'door', photos: 'page', stool: 'stool', shrine: 'bell', train: 'train', broth: 'pot', bicycle: 'ding' }
  async function useSpot(id: string) {
    const e = engine!, w = e.wait, n = run; if (w.k !== 'use') return
    busy = true; if (id === 'till') { drawerOpen = /^Open/.test(w.text) ? S().night : 0; closing = !drawerOpen }
    if (id === 'stump') { const p = v3(here!.spots.stump!); player.seat = new THREE.Vector3(p.x, 1.15, p.z); player.glance(new THREE.Vector3(0.6, 1.5, 1.5), 2.5) }
    else if (id === 'seat' || (id === 'window' && here!.id === 'shop')) sit()
    if (id === 'water' && here!.id === 'bridge' && Math.abs(player.pos.z) > 1.4) { player.stroll(player.pos.x * 0.6, Math.sign(player.pos.z) * 0.9); await wait(Math.min(1.9, (Math.abs(player.pos.z) - 0.9) / 1.5)) }
    if (id === 'mirror' && here!.id === 'room') { player.stroll(1.1, 0.2); await wait(0.75); player.glance(new THREE.Vector3(2.1, 1.35, 0.2), 1.6); await wait(0.4) }
    if (id === 'desk' && /[Pp]aint/.test(w.text)) { if (S().night === 14) gather(); hangAhead(S(), true); if (!await act('paint')) return; S().facts.page_hung = S().night; pieces.set([...world.built.values()], S()) /* it dries on the desk (pieces/roomwall.ts) */ }
    else if (id === 'desk') { /* read where one stands: the head stays as it was */ player.settle(); free(); audio.play('page'); await ui.scroll(e.s, [], () => {}); grab() }
    else if (id === 'sign' || id === 'backsoon') { (sign.userData.say as (s: string) => void)(id); turned = id === 'sign' ? Math.PI : 0; player.glance(sign.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.2, 0)), 1.2); await wait(1.25) }
    else if (id === 'post') { await holdPost(); if (n !== run) return; busy = true }
    else await wait(0.35)
    if (n !== run) { closing = false; return }
    busy = false; e.use(w.spot); closing = false; if (id === 'hook' || id === 'ivy') void dress(); wake()
  }
  /** Night 7: both hands round the post while the tanuki hits it. Letting go is no matter: he hits it all the same. */
  async function holdPost() {
    const n = run; player.glide(POST[0], POST[2] - 1, Math.PI, -0.46); await wait(0.8); if (n !== run) return
    player.settle(); player.steady = () => hands.busy; job = 'hold_post'
    try { await hands.start('hold_post', { short: false }) } finally { job = undefined; knocks.held = false; ui.tip(null) }
  }
  /** Into the window seat: toward the company if there is any, otherwise toward the street. You sit there until you get up. */
  function sit(own = false) {
    const p = here!.spots.seat!, s = S(), taken = (spot: string) => s.people.some((q) => mine(q) && q.spot === spot) || resters().includes(spot) // beside a guest, not on their lap
    player.seat = new THREE.Vector3(s.night === 11 ? 2.1 : !taken('seat') ? p[0] : taken('bench') ? 3.75 : 2.25, 1.15, 2.75); if (!s.shown.includes('seated')) s.shown.push('seated')
    S().facts.resting = own ? s.night : 0; quiet = 0; if (own) { audio.play('cloth', { gain: 0.5 }); on({ e: 'save' }) }
    player.glance((own ? null : company()) ?? new THREE.Vector3(player.seat.x, 1.45, 8), own ? 1.2 : 2)
  }
  /** Down because you felt like it, not because the story asked. */
  const resting = () => !!player.seat && here?.id === 'shop' && !!engine && S().facts.resting === S().night && S().shown.includes('seated')
  /** Nobody waits for you, and the story does not want the seat itself. Somebody still on the way in is met by the door chime. */
  function seatFree() {
    const w = engine!.wait, f = S().fx; if (player.seat || (f && f !== 'two' && f !== 'clear') || (S().people.some((p) => mine(p) && p.spot === 'seat') && S().people.some((p) => mine(p) && p.spot === 'bench'))) return false
    return w.k === 'go' || (w.k === 'use' && w.spot !== 'seat' && w.spot !== 'window') || (w.k === 'talk' && walking.has(w.who))
  }
  /** Seconds since you last did anything while you sit: after three there is nothing on the screen. */
  let quiet = 0, late = 0
  const across = lateWindow(); frames.shop.group.add(across.object)
  /** The kettle was filled: a cup stands ready for the first guest. */
  const ready = readyCup(); frames.shop.group.add(ready.object)
  const trayBox: [number, number, number, number] = [TRAY.x - 0.17, TRAY.z - 0.17, TRAY.x + 0.17, TRAY.z + 0.17]
  const meal = createMeal({ hands: () => camera.getObjectByName('hands'), reduced, sound: (n) => audio.play(n) })
  const CUPS = ['tea_cup', 'coffee_cup']
  /** A cup in your hand, and you sit: it is yours, unless you give it to somebody after all. */
  const mayDrink = () => resting() && !meal.running && !busy && !speaking && CUPS.includes(inHand() ?? '')
  async function drink() {
    const cup = inHand()!, n = run; quiet = 9; ui.prompt(null); await meal.start(cup); if (n !== run) return // whoever gets up half way takes the rest standing
    meal.holds = null; S().facts['cup_' + S().night] = cup; engine!.lose(cup); audio.play('put'); pieces.set([...world.built.values()], S()); on({ e: 'save' }); refresh()
  }
  /** Night 11: the tanuki brings it, sets it down in front of you, and you eat. The story goes on when the bowl is empty. */
  async function served() {
    const n = run, live = () => n === run, piece = pieces.find('table')?.parent, a = actors.get('tanuki'); if (!piece || !here || here.id !== 'shop' || S().facts.dish_eaten) return
    busy = true; ui.prompt(null); piece.userData.wait = true
    if (a) { const from = a.object.position.clone(); player.glance(face(a), 1.4); carry(a, dishOf(S())); await Promise.race([goTo(a, [[new THREE.Vector3(TRAY.x - 0.62, 0, TRAY.z - 0.28), 1.5]]), wait(5)]); if (!live()) return; a.object.getObjectByName('gift')?.removeFromParent(); void wait(1.1).then(() => { if (live() && actors.get('tanuki') === a) void goTo(a, [[from, 1.1]]) }) }
    piece.userData.wait = false; pieces.set([...world.built.values()], S()); audio.play('put'); player.glance(TRAY, 1.5); await wait(1.5); if (!live()) return
    piece.userData.held = true; pieces.set([...world.built.values()], S()); player.glance(new THREE.Vector3(TRAY.x - 1, 0.72, TRAY.z - 0.3), 1.2); const eaten = meal.start(dishOf(S())); refresh(); await eaten; if (!live()) { piece.userData.held = false; return }
    piece.userData.held = false; meal.holds = null; S().facts.dish_eaten = true; pieces.set([...world.built.values()], S()); audio.play('put'); refresh(); on({ e: 'save' }); await wait(0.6); if (live()) busy = false
  }
  /** Night 11, four o'clock: you dry, she washes. Three cups side by side, and then everybody goes home. */
  async function drying() {
    const n = run, live = () => n === run, a = actors.get('crane'); if (!here || here.id !== 'shop') return
    busy = true; ui.prompt(null); await ui.wipe(true); if (!live()) return
    player.seat = null; S().shown = S().shown.filter((x) => x !== 'seated' && x !== 'dish'); S().facts.resting = 0; pieces.set([...world.built.values()], S(), true); refresh()
    player.stand(2.6, -2.12, 0.42, -0.3); if (a) a.object.position.set(1.62, 0, -2.7)
    const row = washed(); row.set(0, false); frames.shop.group.add(row.object); await ui.wipe(false)
    for (let i = 0; i < 3 && live(); i++) { row.set(i, true); audio.play('cup', { gain: 0.6 }); const done = meal.wipe('tea_cup'); refresh(); await done; if (!live()) break; meal.holds = null; row.set(i + 1, false); refresh(); audio.play('put'); await wait(0.45) }
    if (live()) { await wait(0.5); if (live()) busy = false }
    void wait(20).then(() => row.object.removeFromParent()); if (!live()) row.object.removeFromParent()
  }
  /** Every frame. */
  function atRest(dt: number, t: number) {
    { const all = player.ground.solid, i = all.indexOf(trayBox), there = here?.id === 'shop' && S().shown.includes('dish'), p = player.pos, clear = p.x < trayBox[0] - 0.25 || p.x > trayBox[2] + 0.25 || p.z < trayBox[1] - 0.25 || p.z > trayBox[3] + 0.25; if (there && i < 0 && clear) all.push(trayBox); else if (!there && i >= 0) all.splice(i, 1) }
    meal.update(dt, t); const on = resting(); quiet = on ? quiet + dt : 0
    if (on && meal.running) quiet = Math.max(quiet, 9); ui.resting(on && quiet > 3 && !speaking && !ui.modal)
    // a light over the road, after a while: on for half a minute, and off again
    late = on ? late + dt : 0; const u = late % 75; across.set(on ? THREE.MathUtils.smoothstep(u, 18, 18.25) * (1 - THREE.MathUtils.smoothstep(u, 48, 48.2)) : 0)
    calm += ((on ? 1 : 0) - calm) * (1 - Math.exp(-dt * 1.2)); const soft = Math.round((1 - 0.4 * calm) * 20) / 20; if (soft !== softly) { softly = soft; vols() }
  }
  let calm = 0
  /** The middle of a group, when there is one. */
  function company() {
    if (S().night === 11 && here?.spots.party) return v3(here.spots.party)
    const all = S().people.filter(mine).map((p) => here!.stands[p.spot]).filter((p) => !!p); if (all.length < 2) return null
    return new THREE.Vector3(all.reduce((n, p) => n + p![0], 0) / all.length, 1.2, all.reduce((n, p) => n + p![2], 0) / all.length)
  }
  /** What stands on the counter is worked at bent over it, like a cook: x, z of the thing, how far from it the eyes are on your side, how high, and how far down they look. Your feet stay where they are. */
  const OVER: Partial<Record<HandAction, [number, number, number, number, number]>> = { oden: [-1.3, -1.6, 0.42, 1.47, -0.83] }
  type Lean = { eye: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; by: THREE.Vector3; yaw: number; pitch: number; home: [number, number]; long: number; u: number; back: boolean }
  let lean: Lean | null = null
  const upright = (out: THREE.Vector3) => out.set(player.pos.x, player.level + 1.55, player.pos.z), turnBy = (d: number) => Math.atan2(Math.sin(d), Math.cos(d))
  function bend(a: HandAction) {
    const it = OVER[a]; if (!it || here?.id !== 'shop' || (player.seat && !lean)) return false
    const [x, z, off, high, pitch] = it, side = player.pos.z > z ? 1 : -1, from = camera.position.clone(), to = new THREE.Vector3(x, high, z + side * off), by = from.clone().lerp(to, 0.5)
    // round whoever stands on the way there, not through them
    const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1
    for (const o of [...actors.values()].filter(near).map((q) => q.object.position)) { const k = ((o.x - from.x) * dx + (o.z - from.z) * dz) / (d * d), s = ((o.x - from.x) * dz - (o.z - from.z) * dx) / d; if (k > 0.1 && k < 1 && Math.abs(s) < 0.5) { const push = ((s > 0 ? -1 : 1) * (0.6 - Math.abs(s))) / Math.max(0.35, 2 * k * (1 - k)); by.x += (dz / d) * push; by.z -= (dx / d) * push } }
    const eye = from.clone(); player.settle(); player.seat = eye
    lean = { eye, from, to, by, yaw: turnBy((side > 0 ? 0 : Math.PI) - player.yaw), pitch: pitch - player.pitch, home: lean?.home ?? [player.yaw, player.pitch], long: reduced() ? 0.01 : 0.62, u: 0, back: false }; return true
  }
  /** And up again, back to where you stood and looked. */
  function unbend() { if (!lean || lean.back) return; const l = lean; Object.assign(l, { from: l.eye.clone(), to: upright(new THREE.Vector3()), yaw: turnBy(l.home[0] - player.yaw), pitch: l.home[1] - player.pitch, long: reduced() ? 0.01 : 0.6, u: 0, back: true }) }
  /** Every frame, before the player. What the mouse turns meanwhile is added to it. */
  function leaning(dt: number) {
    const l = lean; if (!l) return
    if (player.seat !== l.eye) { lean = null; return } // you walked off, or are somewhere else
    if (l.u >= 1) { if (l.back) { player.seat = null; lean = null } return }
    const e = (u: number) => u * u * (3 - 2 * u), was = e(l.u), k = e((l.u = Math.min(1, l.u + Math.min(dt, 0.05) / l.long)))
    player.yaw += (k - was) * l.yaw; player.pitch += (k - was) * l.pitch
    const a = (1 - k) * (1 - k), b = 2 * k * (1 - k); l.eye.set(l.from.x * a + l.by.x * b + l.to.x * k * k, l.from.y + (l.to.y - l.from.y) * k, l.from.z * a + l.by.z * b + l.to.z * k * k)
  }
  /** Play a hand action. Longer the first three times, shorter afterwards. */
  async function act(a: HandAction, auto = false) {
    const short = (tries[a] ?? 0) >= 3; busy = true; ui.prompt(null); if (lesson) { lesson = null; ui.tip(null) } // a lesson must not wipe away what the job itself says
    job = auto ? undefined : a; if (a === 'oden') audio.play('pot'); else if (a === 'tea' || a === 'kettle') audio.play('kettle')
    lifted(a, true); const way = !auto && bend(a) ? 0.4 : 0 /* the hands come up while you bend */; player.settle(); player.steady = () => hands.busy
    try { const r = await hands.start(a, { short, auto, way, stay: a === 'paint', tried: tries[a] ?? 0 /* lead: for the short line */ }); if (r && !auto) { tries[a] = (tries[a] ?? 0) + 1; local.set('yonaka-tries', JSON.stringify(tries)) } return r } finally { unbend(); lifted(a, false); job = undefined; busy = false; ui.tip(null) }
  }
  /** Whose umbrella is it? One handle after the other, close by (n02.night). Put back with Esc, they stand there as before and the question stays open. */
  let sorting = false
  async function handles() {
    const e = engine!, n = run, open = handlesAsked(e.wait); if (!open || busy) return
    busy = true; ui.prompt(null); player.glide(0.72, 2.05, -2.68, -0.62); await wait(0.35); if (n !== run) return
    if (rack.kinds.length !== open.size || !rack.kinds.every((k) => open.has(k))) { const now = KINDS.filter((k) => open.has(k)), next = rack.kinds.find((k, i) => i > rack.at && open.has(k)); Object.assign(rack, now.length === 3 ? { kinds: now, at: 0, yaw: REST } : { kinds: now, at: Math.max(0, now.indexOf(next!)) }) }
    player.settle(); player.steady = () => hands.busy
    const r = await hands.start('handles', { short: false }); if (n !== run) return
    busy = false; ui.tip(null); sorting = !!r; const answer = r && open.get(r.item as never); if (answer != null) { e.choose(answer); wake() }
  }
  /** One in one piece, for the form (n05.night). The tin comes up as soon as they have asked. Put back is an answer too, but a pause is not. */
  async function tin(who: string, text: string, open: NonNullable<ReturnType<typeof crackersAsked>>, live: () => boolean) {
    ui.want(who, text); await speak(who, text); if (!live()) return
    busy = true; ui.prompt(null); player.settle(); player.steady = () => hands.busy
    for (;;) {
      const r = await hands.crackers(); if (!live()) return
      if (!r && paused) { while (paused) { await wait(0.1); if (!live()) return } continue }
      busy = false; ui.tip(null); engine!.choose(open.get(r ?? 'none')!); return
    }
  }
  /** What the hands hold up does not stand in the shop as well. */
  function lifted(a: HandAction, on: boolean) {
    if (a === 'kettle' || a === 'tea') openings.kettle.value = on ? 1 : 0
    if (a !== 'oden' && a !== 'pour_flask') return
    openings.pot.value = on ? 1 : 0; const broth = world.built.get('shop')?.live.broth; if (broth) broth.visible = !on
    potFood(!on)
  }
  /** The food in the pot on the counter. The shop is asked for by name: what was laid out last may be another place. */
  function potFood(there: boolean) { for (const g of world.loose.shop ?? []) g.traverse((o) => { if (o.userData.pot) o.visible = there }) }
  async function make(a: HandAction, need?: string) {
    const n = run
    if (a === 'micro') { busy = true; ui.prompt(null); player.glide(1.95, -2.3, 0, -0.42); await wait(0.5); if (n !== run) return; busy = false } // up to it, so it is as large as the hand
    const r = await act(a); if (n !== run || !r?.item) return
    engine!.cook(r.item, r.quality, need); refresh()
  }

  // ---- characters ------------------------------------------------------------------------------------------
  /** The gesture that belongs to a line. */
  const gestures = (text: string) => cues(text, (id) => actors.get(id))
  /** Where they sit instead of stand. */
  const seats = ['shop.seat', 'shop.bench', 'stop.bench']
  const at = (spot: string, b: Built = here!) => { const p = v3(b.stands[spot] ?? b.stands.counter!); p.y += b.ground.height?.(p.x, p.z) ?? 0; return p }
  /** Little ones step back from the counter, or you would only see the top of a hood. */
  const placeOf = (a: Actor, spot: string, b: Built = here!) => {
    const p = at(spot, b); if (a.height < 1.25 && b.id === 'shop' && /^counter/.test(spot)) p.z += 0.95; if (b.id === 'shop' && spot === 'counter') p.x += besides(a); if (b.id === 'shop' && spot === 'workroom') p.z = -4.02 /* before her own door */; p.y += raised(a.id, spot)
    if (b.id === 'shop' && !FIXED.includes(spot)) { // a mark of their own, from which everybody can be seen (cast/marks.ts)
      const others = [...actors.values()].filter((o) => o !== a && stood.get(o) === 'shop' && (marks.has(o) || !walking.has(o.id))).map((o) => standing(o))
      const [x, z] = markFor({ who: a.id, y: p.y, face: a.headHeight, top: a.height }, [p.x, p.z], others, S().night === 11 && S().shown.includes('seated') ? SEATED : here?.id === 'shop' && !player.seat && player.pos.z > -1.2 ? { x: player.pos.x, y: USUAL.y, z: player.pos.z } /* you are out on the floor yourself */ : USUAL); p.x = x; p.z = z
    }
    marks.set(a, p.clone()); return p
  }
  /** Places that are what they are: a seat, a doorway, the stool. */
  const FIXED = ['seat', 'bench', 'stockroom', 'workroom', 'stool']
  /** Where everybody has been sent to. */
  const marks = new WeakMap<Actor, THREE.Vector3>()
  const standing = (o: Actor, p = marks.get(o) ?? o.object.position): Stood => { const spot = S().people.find((q) => q.who === o.id)?.spot, low = spot === 'seat' || spot === 'bench' ? 0.3 : 0; return { who: o.id, x: p.x, z: p.z, y: p.y, face: o.headHeight - low, top: o.height - low } }
  /** Nobody else is, or is on the way to, where this one would stand. */
  const apart = (a: Actor, x: number, z: number) => { const me = { ...standing(a), x, z }; return [...actors.values()].every((o) => o === a || stood.get(o) !== stood.get(a) || (overlap(me, standing(o)) < 0.02 && overlap(me, standing(o, o.object.position)) < 0.02)) }
  /** Night 12, at two: the child stands on the third box, and the fox lady sits on a tall stool. */
  const raised = (who: string, spot: string) => (S().night !== 12 || S().phase !== 'two' ? 0 : who === 'zashiki' && spot === 'stockroom' ? BOX.h : who === 'kitsune' && spot === 'counter2' ? PERCH.up : 0)
  /** Each has a side of the counter: who mostly comes for the oden stands by the pot, who comes for a bun or a cup by the steamer. Away from whoever stands there already. */
  const SIDE: Record<string, number> = { office: -0.36, granny: -0.4, inspector: -0.32, futakuchi: -0.34, hitotsume: -0.3, tanuki: -0.36, zashiki: -0.3, student: 0.34, nurse: 0.32, taxi: 0.36, baker: 0.36, singer: 0.34, kitsune: 0.32, kappa: 0.3, lanternghost: 0.34, crane: -0.32, crane_wet: -0.32, clerk: 0.3, teapot: 0.3 }
  function besides(a: Actor) {
    const x = a.id === 'taxi' && S().phase === 'two' ? -0.62 /* to the steam */ : SIDE[a.id] ?? 0, taken = S().people.filter((p) => mine(p) && actors.get(p.who) !== a).map((p) => p.spot)
    return (x > 0 && taken.includes('counter2')) || (x < 0 && (taken.includes('stand2') || taken.includes('stool'))) ? 0 : x
  }
  const mine = (p: { place?: string }) => !p.place || p.place === here?.id
  const walking = new Set<string>()
  /** You can say good evening to whoever has come through the door; they need not have reached the counter. */
  const greets = (who: string) => {
    const a = actors.get(who), p = a?.object.position; if (!p) return !walking.has(who)
    // close enough to be spoken to, and their face in sight: not a head behind a shelf across the shop
    const far = Math.hypot(p.x - camera.position.x, p.z - camera.position.z); if (far > 4) return false
    if (far > 2.2 /* right beside the shelf half a face is enough */ && here?.id === 'shop' && stood.get(a!) === 'shop') {
      // half a face past the shelf's edge is a face: hidden only when both its sides are
      const sx = ((p.z - camera.position.z) / far) * 0.2, sz = (-(p.x - camera.position.x) / far) * 0.2
      if ([-1, 1].every((k) => screened(camera.position, W.set(p.x + k * sx, p.y + a!.headHeight, p.z + k * sz), SHELVES))) return false
    }
    return !walking.has(who) || (here?.id === 'shop' && stood.get(a!) === 'shop' && p.z < 1.7)
  }
  /** Somebody walks to these points, one after the other, round whatever stands in the shop. Whoever is sent somewhere else on the way forgets the rest. */
  const trips = new WeakMap<Actor, number>()
  async function goTo(a: Actor, legs: [to: THREE.Vector3, speed?: number][]) {
    const n = (trips.get(a) ?? 0) + 1; trips.set(a, n)
    for (const [to, speed] of legs) {
      const from = a.object.position, way = stood.get(a) === 'shop' ? wayTo([from.x, from.z], [to.x, to.z], S().owned) : [[to.x, to.z] as const]
      for (const [i, [x, z]] of way.entries()) { await a.goTo(i === way.length - 1 ? to : new THREE.Vector3(x, to.y, z), speed); if (trips.get(a) !== n) return }
    }
  }
  /** Night 1, before opening: the first guest is at the door already, under the lamp, with one hand up at the glass. The story lets them in as soon as you are down: onto the mat, and to the window. */
  const GLASS = new THREE.Vector3(0.38, -0.15, 4.1)
  let outside: Actor | null = null, asked1 = 0
  async function firstGuest() {
    const w = engine!.wait, coming = w.k === 'go' && w.place === 'shop' // while you are still on your way down: whoever comes off the stairs finds them there
    if (S().night === 5 || S().night === 7) return early()
    if (S().night !== 1 || S().phase !== 'dusk' || S().people.some((p) => p.who === 'office') /* in already */ || !(here?.id === 'shop' || coming) || asked1 === run) return
    const n = asked1 = run, a = await loadActor('office').catch(() => null); if (!a) return // then they come in by the door, as on any other night
    if (n !== run || S().phase !== 'dusk' || actors.has(a.id)) { a.dispose(); return }
    a.object.userData.reducedMotion = settings.reducedMotion; a.object.userData.solid = painted(); outside = a; actors.set(a.id, a); into(a, 'shop')
    a.object.position.copy(GLASS); a.appear(0.6)
  }
  /** Night 5: the inspector reads the notice on the door before it is turned, and steps aside for whoever comes in first. Night 7: the tanuki is at work in the street, long before the story greets him. */
  async function early() {
    const s = S(), w = engine!.wait, n = run, five = s.night === 5
    if (five && s.phase === 'evening' && outside?.id === 'inspector' && actors.get('inspector') === outside && !s.people.some((p) => p.who === 'inspector') && outside.object.position.distanceTo(GLASS_SIDE) > 0.5) { void outside.goTo(GLASS_SIDE, 0.8); return }
    if (s.phase !== 'dusk' || asked1 === run || (five ? w.k !== 'use' || w.spot !== 'sign' : w.k !== 'go' || w.place !== 'street')) return
    asked1 = run; begins.mate = null; void loadActor(five ? 'inspector' : 'tanuki').catch(() => null).then((a) => {
      if (!a) return; if (n !== run || S().phase !== 'dusk' || actors.has(a.id)) { a.dispose(); return }
      a.object.userData.reducedMotion = settings.reducedMotion; a.object.userData.solid = painted(); outside = a; actors.set(a.id, a); into(a, five ? 'shop' : 'street')
      a.object.position.copy(five ? GLASS : NAILS); a.appear(0.6); if (!five) begins.mate = a
    })
  }
  const atGlass = (who: string) => !!outside && actors.get(who) === outside && S().phase === 'dusk'
  async function knock() { void outside?.act?.('face') /* the hand goes up */; for (const gain of [0.35, 0.28]) { audio.play('put', { at: [0.3, 1.3, 3.7], in: 'shop', gain }); await wait(0.24) } ui.caption('(two soft knocks on the glass)', toward(0.3, 3.7)); await wait(0.5) }
  /** Whoever got something to eat or drink sits down with it by the window for a while. Only for the eye: the story has said goodbye to them, and no save knows of it. At most two, on the two places there are. */
  const stays = new Map<Actor, string>(), seated = new Set<Actor>()
  const resters = () => [...stays].filter(([a]) => leaving.has(a)).map(([, spot]) => spot)
  /** Somebody of the story sits there, or you do. */
  const claimed = (spot: string) => S().people.some((p) => mine(p) && p.spot === spot) || (!!player.seat && Math.abs(player.seat.x - here!.stands[spot]![0]) < 0.6)
  /** The story has somebody by the window: from the door whoever sits on the near place hides them, also while they ask for something. */
  const expected = () => S().people.some((p) => mine(p) && (p.spot === 'bench' || p.spot === 'seat'))
  function restFor(a: Actor) {
    const w = engine!.wait, food = a.object.getObjectByName('gift')?.children[0]?.name ?? ''
    if (!STAYERS.includes(a.id) || !edible(food) || here?.id !== 'shop' || stood.get(a) !== 'shop' || film || S().fx === 'stool' || [11, 14].includes(S().night) || !['evening', 'two'].includes(S().phase) || !('who' in w) || w.who === a.id || w.who === '_' || !S().people.some((p) => p.who === w.who)) return null // only while there is another guest, or one on the way
    return expected() ? null : ['bench', 'seat'].find((spot) => !claimed(spot) && !resters().includes(spot)) ?? null
  }
  /** Over to the window, two or three sips, and up again once the next guest has been greeted, or as soon as the place or the evening is wanted. False: they were called back, or everybody has gone. */
  async function rest(a: Actor, spot: string) {
    const n = run, phase = S().phase, fx = S().fx, here0 = () => n === run && leaving.has(a) && stays.has(a); stays.set(a, spot)
    const wanted = () => { const w = engine!.wait; return here?.id !== 'shop' || S().phase !== phase || S().fx !== fx || claimed(spot) || expected() || w.k === 'fx' || w.k === 'end' || (w.k === 'use' && (w.spot === 'seat' || w.spot === 'window')) }
    await goTo(a, [[at(spot, world.built.get('shop')!), 1.1]]); if (here0()) seated.add(a)
    let sips = 0, next = 1.6, since = 0, close = false; const met = new Set<string>()
    for (let t = 0; here0() && !wanted(); t += 0.2) {
      const g = S().greeted; if (g !== null && g !== a.id) met.add(g); if (met.size > 1) since += 0.2 // until the guest after next
      const talks = speaking?.who === a.id, p = a.object.position, d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z); const was: boolean = close; close = d < (was ? 2.9 : 2.4)
      if (close) { if (!was) (a as CastActor).feel('soft'); (a as CastActor).lookAt(camera.position.clone()) } else if (was) (a as CastActor).lookAt(null) // they look up when you come near
      if (!talks && !close && t >= next) { void a.act?.(sips === 1 ? 'dream' : 'sip'); sips++; next = t + (sips < 3 ? 5.5 : 14) }
      if (since > 3 && !talks) break
      await wait(0.2)
    }
    seated.delete(a); (a as CastActor).lookAt(null); const ok = here0(); if (!ok) stays.delete(a); return ok
  }
  /** Whoever sits by the window under that name, and what they were given. */
  const sitter = (who: string | null) => [...seated].find((a) => a.id === who && leaving.has(a) && near(a))
  /** Somebody who sits is looked straight at; a guest who waits, or the shelf, is not in the way of that. */
  const atSitter = (who: string | null) => { const w = engine!.wait, a = sitter(who); if (!a || !['use', 'go', 'want', 'talk'].includes(w.k) || (w.k === 'want' && inHand())) return false; const p = a.object.position; return turnBetween(Math.atan2(p.x - camera.position.x, p.z - camera.position.z), Math.atan2(ahead.x, ahead.z)) < 0.24 }
  /** One line about what is in their hands, once each; after that a happy noise. */
  function sitting(a: Actor) {
    const pre = `gave.${S().night}.${a.id}.`, item = Object.keys(S().stats).filter((k) => k.startsWith(pre)).at(-1)?.slice(pre.length) ?? '', line = wordFrom(book, a.id, item)
    if (line) void speak(a.id, line).then(wake)
    else if (!again()) { spoke = performance.now(); (a as CastActor).feel('glad'); void a.act?.('dream'); audio.voice(a.id, 'Mm.', mouth(a)); const p = a.object.position; ui.caption('(a happy “Mm.”)', toward(p.x, p.z)) }
  }
  /** One sits, the other comes in: two lines pass between them on the way to the counter. Nobody waits for it, and it never lies over a request. */
  let chatted = 0
  /** By the window: sat down with what you gave them, or put there by the story and awake. */
  const byWindow = (x: Actor) => (seated.has(x) && leaving.has(x)) || (actors.get(x.id) === x && !walking.has(x.id) && !sleeps(x.id) && S().people.some((p) => mine(p) && p.who === x.id && (p.spot === 'seat' || p.spot === 'bench')))
  async function inPassing(b: Actor) {
    const n = run, night = S().night; if (!CHATTY.includes(night) || chatted === night) return
    const a = [...seated, ...actors.values()].find((x) => x !== b && byWindow(x) && between(book, x.id, b.id).length); if (!a) return
    const free = () => n === run && here?.id === 'shop' && !speaking && !busy && !ui.modal && !hands.busy && !paused && engine!.wait.k === 'talk' && byWindow(a) && actors.get(b.id) === b
    for (let i = 0; i < 60 && n === run && b.object.position.z > 4; i++) await wait(0.1)
    for (const [who, text] of between(book, a.id, b.id)) {
      if (!free()) return
      chatted = night; const me = who === a.id ? a : b; me.talk(true); (me as CastActor).feel(text); audio.voice(who, text, mouth(me)); ui.toast('note', `${NAMES[who]}: “${text}”`)
      await wait(1.9); me.talk(false)
    }
  }
  /** With the windows wiped you see the first one of the evening come: from the far side of the road, past the panes, to the step. */
  const ROAD: [number, number, number][] = [[6, -0.15, 10.4], [3.9, -0.15, 7.2], [2.1, -0.15, 6.1], [0.7, -0.075, 5.6]]
  let overRoad: string | null = null
  async function put(who: string, spot: string, walkIn: boolean | 'back') { walking.add(who); try { await bring(who, spot, walkIn) } finally { walking.delete(who) } }
  async function bring(who: string, spot: string, /** By the front door, from the back room, or there already. */ walkIn: boolean | 'back') {
    const n = run, id = (S().people.find((p) => p.who === who)?.place ?? S().place) as Place, b = world.built.get(id); let a: Actor; if (!b) return
    if (outside && id === 'shop' && actors.get(who) === outside) { // from the glass, in at the door
      const a = outside; outside = null; passing.add(a); audio.play('chime', { at: [0, 2.3, 3.4], in: 'shop' }); ui.caption(CAPTIONS.chime!, toward(0, 3.4)); await wait(0.4); if (n !== run) return
      await goTo(a, [...(a.object.position.distanceTo(GLASS) > 0.5 ? [[GLASS, 1.1] as [THREE.Vector3, number]] : []), [v3(b.way[2]!), 1.1], ...(placeOf(a, spot, b).z < b.way[3]![2] ? [[v3(b.way[3]!), 1.1] as [THREE.Vector3, number]] : []), [placeOf(a, spot, b)]]); passing.delete(a); return
    }
    const back = [...stays.keys()].find((x) => x.id === who && leaving.has(x)); if (back && id === 'shop') { stays.delete(back); seated.delete(back); leaving.delete(back); passing.delete(back); back.object.getObjectByName('gift')?.removeFromParent(); actors.set(who, back); await goTo(back, [[placeOf(back, spot, b)]]); return } // still by the window: up to the counter again
    if (walkIn === true && id === 'shop') for (let i = 0; i < 90 && n === run && [...leaving].some((x) => !stays.has(x) && stood.get(x) === 'shop' && x.object.position.z < 4.9); i++) await wait(0.1) // the door has closed behind the last one; the two pass each other outside
    if (n !== run) return
    const art = who === 'crane' && S().night < 7 && !S().facts.coworker ? 'crane_wet' : who; let got: Actor | null = null
    // a picture that does not arrive is asked for again; the story cannot go on without the person
    for (let i = 0; !got; i++) { got = await loadActor(art).catch((e) => { console.warn('no actor yet', who, e); return null }); if (n !== run) { got?.dispose(); return } if (!got) await wait(Math.min(3, 0.4 * (i + 1))) }
    a = got
    a.object.userData.reducedMotion = settings.reducedMotion; a.object.userData.solid = painted()
    if (n !== run || !S().people.some((p) => p.who === who)) { a.dispose(); return }
    const old = actors.get(who); if (old && stood.get(old) === id) { a.dispose(); await goTo(old, [[placeOf(old, spot, b)]]); return }
    if (old) { actors.delete(who); gone(old) }
    actors.set(who, a); into(a, id)
    if (raised(who, spot) && who === 'kitsune') { a.object.add(perch()); a.object.userData.seats = [...a.object.userData.seats, [PERCH.x, 0, PERCH.z]] }
    if (S().night === 11 && who === 'student') carry(a, 'towel') // they have been watered: the towel, the puddle and the jug say so. Drops beside a face read as tears
    if (S().night === 11 && who === 'tanuki' && S().phase === 'evening') { const l = ladle(); l.name = 'gift'; l.userData.tool = true; l.rotation.z = 0.25; a.object.add(l) } // held like anything else they are given (cast/index.ts)
    if (S().night === 11 && who === 'kasa') { const k = a; void wait(1).then(() => k.act?.('turn')) } // it minds the door, with its back to you
    const gift = S().people.find(p => p.who === who)?.gift
    if (gift) carry(a, gift)
    if (!walkIn || !b.way.length || spot === 'stockroom' || spot === 'cab') { // who lives behind that door is there already, and whoever sleeps in the cab came in it
      a.object.position.copy(placeOf(a, spot, b)); if (spot === 'cab') intoSeat(a.object); a.appear(0.6); return }
    if (walkIn === 'back') { a.object.position.copy(at('workroom', b)); a.appear(0.4); await goTo(a, [[placeOf(a, spot, b)]]); return }
    const keep = id === 'shop' && leaving.size ? -0.36 : 0 // on their own side of the aisle while somebody comes the other way
    const door = id === 'shop' && spot !== 'stockroom'; a.object.position.copy(v3(b.way[0]!)); if (door) a.object.position.lerp(v3(b.way[1]!), 0.5) /* already on the step when the bell rings */
    if (door && overRoad === who) { overRoad = null; a.object.position.copy(v3(ROAD[0]!)); a.appear(0.8); await goTo(a, ROAD.slice(1).map((p) => [v3(p), 1.7])); if (n !== run) return } else a.appear(0.4)
    if (door) { void inPassing(a); passing.add(a); audio.play('chime', { at: [0, 2.3, 3.4], in: 'shop' }); if (here?.id === 'shop') ui.caption(CAPTIONS.chime!, toward(0, 3.4)) }
    const goal = placeOf(a, spot, b)
    await goTo(a, [...b.way.slice(1).filter((p) => goal.z < p[2]).map((p): [THREE.Vector3, number] => [v3([p[0] + (p[2] < 4 ? keep : 0), p[1], p[2]]), p[2] > 2.5 ? 1.7 : 1.1]), [goal]])
    passing.delete(a)
  }
  async function people() { if (S().place === 'tower') return // nobody from the story follows you up there
    for (const [who, a] of [...actors]) if (!photo && a !== outside && !atGlass(who) && !S().people.some((p) => p.who === who)) { actors.delete(who); gone(a) } await Promise.all(S().people.filter((p) => !(walking.has(p.who) || (actors.has(p.who) && stood.get(actors.get(p.who)!) === (p.place ?? S().place) && actors.get(p.who) !== outside /* let in while you came down the stairs */))).map((p) => put(p.who, p.spot, false))) }
  /** When somebody was given what they hold. */
  const given = new WeakMap<Actor, number>()
  async function drop(who: string, how?: string) {
    const a = actors.get(who); if (!a) return; actors.delete(who); leaving.add(a); a.talk(false); const had = given.get(a)
    if (how !== 'fade' && how !== 'back') {
      if (had) { const left = 2.5 - (performance.now() - had) / 1000; if (left > 0) await wait(left) } // they look at what they have, and then at you (cast/taste.ts)
      if (had) await wait(0) /* the story is still taking this step */; const spot = had && !how && leaving.has(a) ? restFor(a) : null; if (spot && !await rest(a, spot)) return
      void a.act?.('leave'); await wait(1.1)
    } if (how === 'fade') a.object.getObjectByName('gift')?.removeFromParent()
    const b = world.built.get(stood.get(a) ?? here!.id)!
    if (how === 'back') await goTo(a, [[v3(b.stands.workroom!)]]) // through to the back room
    if (how !== 'fade' && how !== 'back' && b.way.length && a.object.position.distanceTo(v3(b.way[0]!)) > 0.5) { if (b.id === 'shop') passing.add(a); const shop = b.id === 'shop', z = a.object.position.z /* from the window seat straight to the door, not up the shop first */; await goTo(a, [...b.way].reverse().filter((p) => !shop || p[2] > z).map((p) => [v3([p[0] + (shop && p[2] < 4 ? 0.36 : 0), p[1], p[2]]), shop && p[2] > 3 ? 1.7 : 1.1])) }
    a.object.getObjectByName('gift')?.removeFromParent(); await a.vanish(how === 'fade' ? 1.6 : 0.4); passing.delete(a); if (!leaving.delete(a)) return; stays.delete(a); gone(a)
  }
  /** Night 13: from here on somebody has written down who the traveller is. */
  const painted = () => S().night === 14 || S().notes.some((n) => n.id === 'written')
  /** Whoever stands between you and the one who speaks, or right in your face, steps aside. */
  function clearView(who: string) {
    const a = actors.get(who); if (!a || !here || film || !near(a)) return
    const cam = camera.position, way = (x: number, z: number) => Math.atan2(x - cam.x, z - cam.z), far = (x: number, z: number) => Math.hypot(x - cam.x, z - cam.z)
    const to = a.object.position, D = far(to.x, to.z), dir = way(to.x, to.z)
    const covers = (x: number, z: number) => { const d = far(x, z); return d < D + 0.15 && turnBetween(way(x, z), dir) < Math.atan(0.42 / d) + Math.atan(0.24 / Math.max(D, 0.4)) }
    for (const [id, o] of actors) {
      const p = o.object.position; if ((S().night === 11 && S().people.some((q) => q.who === id && q.spot === 'seat')) || (S().night === 12 && S().phase === 'two' && S().people.some((q) => q.who === 'zashiki'))) continue // whoever sits with you stays there, and at two on night 12 everybody has a place from which all can be seen
      if (id === who || o.height > 1.9 || walking.has(id) || !near(o) || !(covers(p.x, p.z) || (far(p.x, p.z) < 1.15 && turnBetween(way(p.x, p.z), dir) < 1.1))) continue
      const ring = Array.from({ length: 36 }, (_, i) => { const r = 0.6 + 0.45 * Math.floor(i / 12), t = (i / 12) * Math.PI * 2; return [p.x + Math.sin(t) * r, 0, p.z + Math.cos(t) * r] as [number, number, number] })
      const best = [...Object.values(here.stands), ...ring].filter(([x, , z]) => player.fits(x, z) && !covers(x, z) && far(x, z) > 1.5 && (here!.id !== 'shop' || z > -1) && apart(o, x, z)).sort((u, v) => Math.hypot(u[0] - p.x, u[2] - p.z) - Math.hypot(v[0] - p.x, v[2] - p.z))[0]
      if (best) { const to = new THREE.Vector3(best[0], here.ground.height?.(best[0], best[2]) ?? 0, best[2]); marks.set(o, to); void goTo(o, [[to, 1.5]]) }
    }
  }
  /** From where each has been brought into view in this part of the night. Asked again from another corner of the shop, five times at most. */
  const brought = new Map<string, THREE.Vector3[]>()
  /** The mark somebody stepped away from, and the step: they never get further from that mark (seen.ts). */
  const steps = new WeakMap<Actor, { home: readonly [number, number]; to: THREE.Vector3 }>()
  const wayLong = (p: THREE.Vector3, x: number, z: number) => { let d = 0, q: readonly [number, number] = [p.x, p.z]; for (const v of wayTo(q, [x, z], S().owned)) { d += Math.hypot(v[0] - q[0], v[1] - q[1]); q = v } return d }
  /** Whoever speaks from behind a shelf, a pile of goods or somebody else takes a step into view, and is there when this is done. When there is no such step, the player glides a little to the side. */
  async function intoView(who: string) {
    const n = run, place = here, key = [S().night, S().phase, place?.id, who].join(), been = brought.get(key) ?? []; if (atGlass(who) || been.length > 4 || marching || paradeCard.going) return
    const still = () => n === run && here === place && !film && !travelling && actors.has(who) && [speaking, engine!.wait].some((w) => w && 'who' in w && w.who === who)
    const eye = new THREE.Vector3(), rests = () => { const d = eye.distanceTo(camera.position); eye.copy(camera.position); return d < 0.02 }; rests()
    for (let i = 0; i < 60; i++) { await wait(0.1); if (!still()) return; if (rests() && !walking.has(who)) break }
    const a = actors.get(who); if (!a || !near(a) || walking.has(who) || been.some((p) => p.distanceTo(eye) < 1.2)) return
    const p = a.object.position, shop = place!.id === 'shop', others = [...actors.values()].filter((o) => o !== a && near(o)).map((o) => standing(o)), me = standing(a, p), D = Math.hypot(p.x - eye.x, p.z - eye.z); if (D > (shop ? 8 : 6)) return
    brought.set(key, [...been, eye.clone()])
    const free = await sight(scene, (o) => o === camera || o === you.object || o === sky.object || [...actors.values(), ...leaving].some((x) => x.object === o), new THREE.Box3().setFromPoints([eye, new THREE.Vector3(p.x, p.y + 0.3, p.z) /* down to the shelves too, not only what is as high as the two heads */, new THREE.Vector3(p.x, p.y + a.height, p.z)]).expandByVector(new THREE.Vector3(1.9, 0.1, 1.9))); if (!still() || Math.hypot(camera.position.x - eye.x, camera.position.z - eye.z) > 0.3) return
    if (clearly(hidden(eye, me, others, free, shop))) return
    const spot = S().people.find((q) => q.who === who)?.spot ?? '', fixed = seats.includes(place!.id + '.' + spot) || (shop && FIXED.includes(spot)) || raised(who, spot) > 0 /* nor off a box */, was = steps.get(a), home = was && marks.get(a) === was.to ? was.home : [p.x, p.z] as const
    const open = (x: number, z: number, x0: number, z0: number) => [0.34, 0.67, 1].every((u) => player.fits(x0 + (x - x0) * u, z0 + (z - z0) * u))
    const step = fixed ? null : intoOpen({ eye, me, home, others, free, shop, fits: (x, z) => player.fits(x, z), ground: (x, z) => place!.ground.height?.(x, z) ?? 0, way: (x, z) => (shop ? wayLong(p, x, z) : open(x, z, p.x, p.z) ? Math.hypot(x - p.x, z - p.z) : Infinity) })
    if (step) { const at = new THREE.Vector3(step[0], place!.ground.height?.(step[0], step[1]) ?? 0, step[1]); marks.set(a, at); steps.set(a, { home, to: at }); player.glance(face(a, at), 0.9); await goTo(a, [[at, 1.3]]); if (still()) player.glance(face(a), 0.9); return }
    if (reduced() || !player.standing || hands.busy) return
    const aside = lookRound({ eye, me, others, free, shop, open: (x, z) => open(x, z, player.pos.x, player.pos.z) })
    if (aside) { const f = face(a, p, eye.clone().setX(aside[0]).setZ(aside[1])); player.glide(aside[0], aside[1], Math.atan2(aside[0] - f.x, aside[1] - f.z), Math.atan2(f.y - eye.y, Math.hypot(f.x - aside[0], f.z - aside[1]))) }
  }
  /** In the shop a first word waits until whoever says it has come out from behind what hides them, three seconds at most. */
  async function inOpen(who: string) {
    const a = actors.get(who); if (!a || here?.id !== 'shop' || !near(a) || atGlass(who) || film || marching || paradeCard.going) return
    const hid = () => maybe(camera.position, standing(a, a.object.position), [...actors.values()].filter((o) => o !== a && near(o)).map((o) => standing(o))); if (!hid()) return
    ui.clear(); hush = true; let there = false; void turnTo(who).finally(() => { there = true })
    for (let i = 0; i < 30 && !there && (!walking.has(who) || hid()); i++) await wait(0.1)
    hush = false
  }
  /** Look a little lower than this, so that it lies in the upper third of the picture, over the text. */
  const above = (p: THREE.Vector3, eye = player.seat ?? camera.position) => { const d = Math.hypot(p.x - eye.x, p.z - eye.z), most = Math.atan2(p.y - eye.y, d) - Math.atan(0.4 * Math.tan((camera.fov * Math.PI) / 360)); return p.setY(eye.y + Math.tan(Math.max(-1.1, most)) * d) }
  const face = (a: Actor, at = a.object.position, eye?: THREE.Vector3) => above(at.clone().setY(at.y + a.headHeight * 0.92), eye)
  /** Where the text box starts: 0 at the top of the window, 1 at the bottom. */
  const speechTop = () => { const top = document.querySelector('.speech')?.getBoundingClientRect().top; return top ? top / innerHeight : 1 }
  /** His sandals above the text box, and once more when the box has its height: it is laid out a moment after the line opens. */
  function toSandals(live: () => boolean, spot: (top: number) => THREE.Vector3 | null, seconds: number) {
    const top = speechTop(), p = spot(top); if (p) player.glance(p, seconds)
    void wait(0.06).then(() => { const now = speechTop(); if (!live() || now >= top - 0.01) return; const q = beto.again(now); if (q) player.glance(q, seconds) })
  }
  /** Turn to who speaks. Somebody you cannot see still speaks from somewhere: from the floor a little way off, where their feet are. */
  async function turnTo(who: string) {
    const a = who === 'beto' ? undefined : actors.get(who) // he counts as a guest on later nights, but there is no face to look at
    if (a) { if (!near(a)) return; const talks = [speaking, engine!.wait].some((w) => w && (w.k === 'say' || w.k === 'ask') && w.who === who); player.glance(talks ? face(a) : a.object.position.clone().setY(a.object.position.y + a.headHeight * 0.92), 0.9); clearView(who); if (talks) await intoView(who) }
    else if (who === 'beto' && here) { const p = beto.glance(); if (p) player.glance(p, 1.2) } // to the sandals, where they really are
  }

  // ---- story events ----------------------------------------------------------------------------------------
  let queue: (() => void | Promise<void>)[] = []
  /** Outside for a moment: the new room arrives on the tower. */
  const under: (() => void)[] = []
  let film: { from: THREE.Vector3; at: THREE.Vector3 } | null = null
  const drift = new THREE.Vector3()
  let grown: string | null = null
  async function reveal(room: string, live: () => boolean, window = false) {
    grown = null
    const back = here!.id, pose: [number, number, number] = [player.pos.x, player.pos.z, player.yaw]; busy = true; travelling = true; hands.hold(null); ui.prompt(null)
    await ui.wipe(true); if (!live()) return
    const jobs = S().shown.includes('seated'); await show('street'); if (!live()) return
    const g = extras.children.find((c) => c.name === 'room_' + room), at = g ? g.position.clone() : new THREE.Vector3(0, 6, 0)
    film = { from: new THREE.Vector3(1.4 + at.x * 0.6, 2.2, 9.6), at: at.clone().add(new THREE.Vector3(-at.x * 0.45, 0.2, 0)) }
    const full = g?.scale.x ?? 1; if (g) g.scale.setScalar(0.001)
    ui.visible(false); await ui.wipe(false); await wait(0.4); if (!live()) return
    audio.play('unlock')
    for (let i = 0; i <= 40 && g; i++) { const u = i / 40, k = reduced() ? u : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; g.scale.setScalar(Math.max(0.001, full * k)); await wait(0.022); if (!live()) return }
    wonder.event('room:' + room); ui.toast('room', roomNames[room]!); ui.caption('(wood creaks and settles)'); ui.tip(roomPerks[room] ?? null)
    await wait(2.6); if (!live()) return
    ui.tip(null); await ui.wipe(true); if (!live()) return
    film = null; await show(back, window ? [2.6, 2.35, Math.PI] : pose); if (!live()) return; if (jobs && back === 'shop') sit()
    if (window) { parade(600); if (jobs) player.glance(new THREE.Vector3(2.4, 1.3, 8.5), 2.5) }
    ui.visible(true); await ui.wipe(false); busy = false; travelling = false
  }
  /** In your sight nobody comes out of thin air: in at the door, or from the back room. Your eyes go along with whoever speaks meanwhile. */
  async function comeIn(who: string, spot: string) {
    const n = run; if (SUDDEN.includes(who)) return put(who, spot, false)
    const says = () => n === run && engine!.wait.k === 'say' && engine!.wait.who === who; if (seats.includes('shop.' + spot) && actors.has(who) && S().facts.stirs === who) while (says()) await wait(0.2) // said standing where you see them; then they go and sit down, behind the shelf
    if (n !== run) return
    let there = false; const walk = put(who, spot, who === 'crane' ? 'back' : true).finally(() => { there = true }), speaks = () => n === run && [speaking, engine!.wait].some((w) => w && (w.k === 'say' || w.k === 'ask') && w.who === who)
    for (let i = 0; i < 40 && !there; i++) { await wait(0.5); const a = actors.get(who); if (!there && a && speaks()) player.glance(face(a), 0.7) }
    await walk; if (speaks()) void turnTo(who)
  }
  /** These do come out of thin air. */
  const SUDDEN = ['lanternghost', 'forgotten', 'kasa', 'clerk', 'zashiki']
  function on(e: Ev) {
    switch (e.e) {
      case 'enter': if (!travelling && here) {
        const go = () => put(e.who, e.spot ?? 'counter', !e.quiet)
        if (doorway && !e.quiet && !doorway.late.length && S().prep.includes('windows') && ![1, 9].includes(S().night)) overRoad = e.who
        if (e.who === 'kasa' && here.id === 'hill' && paradeCard.going) queue.push(async () => {
          const n = run
          busy = true
          await lastOfAll()
          if (n === run) busy = false
        })
        else if (doorway) (e.quiet ? doorway.early : doorway.late).push(go)
        else if (e.quiet && here.id === 'shop') queue.push(() => { const w = engine!.wait; if (w.k === 'fx' && w.name === 'two') under.push(go); else void comeIn(e.who, e.spot ?? 'counter') }) // whoever is simply there at two comes in under the change of light
        else void go()
      } break
      case 'leave': if (e.who === 'all') for (const w of [...actors.keys()]) void drop(w, e.how); else void drop(e.who, e.how); break
      case 'move': { const a = actors.get(e.who); const b = a && world.built.get(stood.get(a)!); if (a && b) void goTo(a, [[placeOf(a, e.spot, b)]]); if (resting() && (e.spot === 'seat' || e.spot === 'bench')) sit(true) /* you move up */; break }
      case 'react': { const a = actors.get(e.who); a?.mood(e.good ? 'glad' : 'puzzled'); audio.play(e.good ? 'success' : 'put'); if (a) setTimeout(() => a.mood('idle'), 1800); break }
      case 'item': if (e.gained && items[e.item]?.keep) gifts.push(items[e.item]!.name); break
      case 'yen': if (e.n > 0) { audio.play('coin'); if (!S().people.some((p) => (p.place ?? S().place) === S().place)) ui.toast('yen', `+¥${e.n}`) } break // while somebody stands there the till shows it
      case 'note': audio.play('page', { gain: 0.6 }); ui.caption('(a brush on paper)'); if (e.note.id === 'written') queue.push(() => { S().fx = ''; void look.fx('clear', reduced()); for (const a of actors.values()) a.object.userData.solid = true }); break
      case 'unlock': grown = e.room; break // shown after the last words of the dawn, on the way to the window
      case 'mood': audio.mood(e.name as Mood); break
      case 'look': queue.push(() => lookAt(e.name)); break
      case 'show': queue.push(async () => { if (!here) return; if (e.name === 'dish' && e.on) return served(); if (e.name === 'drying' && e.on) return drying(); if (e.name === 'five_teas' && e.on) void actors.get('kasa')?.act?.('turn'); if (e.name.startsWith('tell_')) return holds(e.name.slice(5), e.on); if (['stool', 'umbrellas', 'footprints', 'stall', 'train', 'fog_door', 'cab'].includes(e.name)) await dress(); else pieces.set([...world.built.values()], S()); if (e.name === 'parade' && e.on && S().phase === 'dawn' && here.id === 'shop') await watchParade() }); break
      case 'sfx': if (e.name === 'bicycle' || e.name === 'bicycle_far') { const gain = e.name === 'bicycle' ? 0.9 : 0.35; for (const at of [0, 260]) setTimeout(() => audio.play('ding', { gain }), at); ui.caption(gain > 0.5 ? '(a bicycle bell, twice)' : '(a bicycle bell, further off)'); break }
        audio.play(e.name as Sfx); ui.caption(CAPTIONS[e.name] ?? '', e.name === 'chime' && here?.id === 'shop' ? toward(0, 3.4) : undefined); break
      case 'phase': laid = []; if (e.name === 'evening' && here?.id === 'shop' && !travelling) doorway = { early: [], late: [] }; queue.push(async () => {
        const opens = doorway; if (opens) { busy = true; await wait(0.15); await ui.wipe(true); player.stand(0.1, -2.45, Math.PI, 0); passerby.clear() /* one person out there, and it is the guest */; await Promise.all(opens.early.map((f) => f())) } mood(); for (const a of actors.values()) { const g = a.object.getObjectByName('gift'); if (!g?.userData.worn && !(g?.userData.tool && e.name === 'evening')) g?.removeFromParent() }
         if (S().phase === 'dawn') { void look.fx('clear', reduced()); wonder.event('fx:clear') } if (here?.id === 'shop') await dress(); if (opens) { refresh(); await wait(0.15); await ui.wipe(false); busy = false; doorway = null; await wait(0.3); for (const f of opens.late) void f() } }); break
      case 'weather': queue.push(mood); break
      case 'save': saves.store(structuredClone(S())).catch(() => { if (!noSpace) { noSpace = true; ui.toast('save', 'This browser is not letting the game save') } }); break
    }
  }
  /** While the shop opens: who is there already, and who comes in once you stand behind the counter. */
  let doorway: { early: (() => Promise<void>)[]; late: (() => Promise<void>)[] } | null = null
  /** Things put on the floor for somebody you cannot see. */
  let laid: { place: Place; name: string; at: THREE.Vector3 }[] = []
  /** Names of things just given to you. They show once the line that explains them has been read. */
  let gifts: string[] = []
  const labels = () => { for (const g of gifts.splice(0)) ui.toast('item', g) }
  let noSpace = false, hush = false
  /** Night 3: the wind finds the bell of the bicycle. Once you are clear of the door the head turns to it. */
  async function tinkle() {
    const n = run, on = () => n === run && engine!.wait.k === 'use' && engine!.wait.spot === 'bicycle'
    for (let i = 0; i < 400 && on() && !(here?.id === 'street' && player.pos.z > 4.7); i++) await wait(0.1)
    const p = here?.spots.bicycle; if (!on() || !p) return
    audio.play('ding', { at: v3(p), in: 'street', gain: 0.4 }); ui.caption('(the bicycle bell, in the wind)', toward(p[0], p[2])); player.glance(v3(p), 1.8)
  }
  /** The story wants you to see something: a person, one of the statues, or a spot. */
  async function lookAt(name: string) {
    if (name === 'bicycle') { void tinkle(); return } // not from the doorstep, where the wall is in the way
    const n = run; for (let i = 0; i < 15 && (travelling || (!actors.has(name) && !here?.spots[name] && name !== 'behind' && name !== 'slip' && !/^statue/.test(name) && !pieces.find(name))); i++) await wait(0.12)
    if (n !== run || !here) return
    if (wonder.alone && name === 'suitcase') { const [x, , z] = here.spots.train!; player.glance(new THREE.Vector3(x + 1.62, 0.72, z - 1.83), 2.4); return } // the brown one on the seat, from wherever one stands in the aisle (ride.ts)
    const aboard = wonder.alone && ({ carriage_window: [0.6, -0.05, -5] } as Record<string, number[]>)[name]
    if (aboard) { player.glance(camera.position.clone().add(v3(aboard)), 2.4); return }
    if (name === 'behind') { const c = camera.position; player.glance(new THREE.Vector3(c.x + Math.sin(player.yaw) * 2, 1.2, c.z + Math.cos(player.yaw) * 2), 2.2); return }
    const a = actors.get(name), k = Number(name.slice(6)), piece = pieces.find(name), p = a ? a.object.position.clone().add(new THREE.Vector3(0, a.headHeight * 0.8, 0)) : /^statue\d/.test(name) ? v3(JIZO[k]!) : name === 'slip' ? SLIP.clone() : piece ? piece.getWorldPosition(new THREE.Vector3()) : here.spots[name] && v3(here.spots[name]!)
    if (piece && p && (name === 'workroom_shut' || name === 'workroom_open')) {
      const [x, z] = [4.02, -2.72], far = Math.hypot(player.pos.x - x, player.pos.z - z) > 4.5; if (far) { await ui.wipe(true); if (n !== run) return } // before the passage, its curtain drawn aside
      player[far ? 'stand' : 'glide'](x, z, Math.atan2(x - p.x, z - p.z), Math.atan2(p.y - 1.55, Math.hypot(p.x - x, p.z - z)))
      if (far) await ui.wipe(false)
    } else if (p) player.glance(p, 1.8)
  }
  const CAPTIONS: Record<string, string> = { beep: '(the fax machine beeps)', chime: '(door chime)', cloth: '(cloth rustles)', door: '(a door creaks)', drop: '(something drops on the floor)', flip: '(a sign flips over)',
    hop: '(the umbrella hops)', leaf: '(a leaf skitters)', match: '(a match strikes)', pour: '(water pours)', slurp: '(a happy slurp)', stool: '(a stool creaks)', thunder: '(thunder, outside)', train: '(a train, far off)', umbrella: '(an umbrella shakes itself)', unfold: '(wood creaks, overhead)' }
  /** What makes the small noise when one stands about. */
  const NOISES: Partial<Record<Sfx, string>> = { sign: '(the shop sign tapping)', cloth: '(cloth rustles)', page: '(paper rustles)', leaf: '(a leaf skitters)', till: '(the till drawer rattles)', door: '(a door creaks)',
    beep: '(the fax machine beeps)', stool: '(a stool creaks)', bell: '(a small bell)', train: '(a train)', pot: '(the pot bubbles)', sizzle: '(oil sizzling in a pan)', pour: '(water runs)', latch: '(a latch clicks)' }
  /** The thing itself, where the noise alone does not say which. */
  const AT: Record<string, string> = { bicycle: '(the bicycle bell, in the wind)', hook: '(cloth rustling on its hook)', desk: '(paper rustling on the desk)', board: '(paper rustling on the notice board)', photos: '(the photographs tapping the wall)', ivy: '(ivy rustling)', locker: '(a locker door creaking)', stockroom: '(the stockroom door creaking)',
    shrine: '(the bell of the shrine)', stool: '(the stool creaking)', broth: '(the oden pot bubbling)', till: '(the till drawer rattling)', fax: '(the fax machine beeping)', train: '(the train)', window: '(a tap on the window)', seat: '(a tap from the window seat)', mirror: '(a tap on the mirror)', stairs: '(a tap on the stairs)', shelf: '(a packet tapping the shelf)', stump: '(a tap on the tree stump)', water: '(water lapping under the bridge)', door: '(a tap on the door)' }
  /** The yaw still to go to face a place, left positive: where a caption says the sound is. */
  const toward = (x: number, z: number) => { const a = Math.atan2(x - player.pos.x, z - player.pos.z) - player.yaw - Math.PI; return Math.atan2(Math.sin(a), Math.cos(a)) }
  /** Your hands are empty until you take something or pick it from your pockets, so nothing is ever held out by accident. */
  const inHand = () => (S().bare ? undefined : S().bag[S().held])
  /** What the player chose from their pockets with a key or the wheel. A keepsake is only taken out for that. */
  let picked: string | null = null, load: string | null = null
  const choose = (i: number) => { if (!engine!.select(i)) return false; picked = inHand() ?? null; learned('wheel'); refresh(); ui.pockets(); return true }
  /** Hands free again: the same number once more, or one turn of the wheel past the last thing. */
  const stow = () => { if (!engine!.stow()) return false; learned('wheel'); refresh(); ui.pockets(); return true }
  /** What stands in the row. The cloth from the loom is there for whoever would be glad of it. */
  const row = () => { const s = S(); return engine!.row((id) => id === 'cloth_woven' && (!!s.facts.asleep || s.people.some((p) => rooms.gives(p.who, id)))) }
  function refresh() {
    const s = S(), w = engine!.wait, h = inHand() ?? (w.k === 'statues' && s.bag.includes('hat_bundle') ? 'hat_bundle' : undefined)
    for (const hot of dressed.get('shop')?.hots ?? []) {
      const id = stockId(hot.id)
      if (id && hot.thing) hot.thing.visible = !s.bag.includes(id)
    }
    { const back = engine!.returnable; ui.hud(s.bare ? { ...s, held: -1 } : s, row(), !!back && !engine!.asks(back)) } if (h !== picked) picked = null
    const model = h && (h === 'cloth_woven' ? h : items[h]!.model ?? h); load = rooms.carrying; hands.hold(meal.holds ?? beside.hand ?? load ?? (model && (!items[h]!.keep || (picked && (h === 'cloth_woven' || hasProp(model))) || ['want', 'statues'].includes(w.k)) ? model : null))
  }
  /** A request is spoken once. After that you can ask again, or read it in the scroll. Text in (brackets) is something you see. */
  let speaking: { k: 'say'; who: string; text: string } | null = null
  async function speak(who: string, text: string) {
    if (speaking) return
    const a = actors.get(who) ?? sitter(who) ?? [...callers.keys()].find((x) => x.id === who), seen = /^\((.*)\)$/.exec(text); speaking = { k: 'say', who: seen ? '_' : who, text }; ui.prompt(null)
    await inOpen(who); void turnTo(who); gestures(text)
    if (!seen) { a?.talk(true); audio.voice(who, text, mouth(a)) }
    await ui.say(seen ? '_' : who, seen ? seen[1]! : text); a?.talk(false); speaking = null
  }
  /** Whoever sits or stands in a tower room of their own accord, and the way they look. The story does not know about them. */
  const callers = new Map<Actor, number>()
  async function caller(who: string, at: { x: number; y: number; z: number; yaw: number; kneel?: boolean } | null) {
    const old = [...callers.keys()].find((a) => a.id === who)
    if (!at) { if (old) { callers.delete(old); leaving.add(old); await old.vanish(0.9); leaving.delete(old); gone(old) } return }
    if (old) { old.object.position.set(at.x, at.y - (at.kneel ? 0.46 : 0), at.z); return }
    const n = run, a = await loadActor(who); if (n !== run || here?.id !== 'tower') { a.dispose(); return }
    a.object.userData.reducedMotion = settings.reducedMotion; a.object.userData.solid = painted(); callers.set(a, at.yaw); into(a, 'tower'); a.object.position.set(at.x, at.y - (at.kneel ? 0.46 : 0), at.z); if (at.kneel) void a.act('sit') /* made for a bench of 0.45: this low the knees are on the mat and the rest is under it */; a.appear(0.9)
  }
  const rooms = createRooms({
    state: S, book, settings: () => settings, wait, sound: (n) => audio.play(n), save: () => on({ e: 'save' }), gain: (i) => { engine!.gain(i); labels(); refresh() }, pay: (n) => engine!.pay(n),
    say: speak, guest: caller, // what you see is written in (brackets), as everywhere
  })
  frames.tower.group.add(rooms.loose.tower); frames.shop.group.add(rooms.loose.shop)
  /** A cloth from the loom is a present for anybody. It has to be chosen from the pockets, or they have to be waiting for something. */
  const present = (who: string | null) => { const it = inHand(), k = engine!.wait.k; return who && it && !sitter(who) && (k === 'want' || (k === 'talk' && picked === it)) && rooms.gives(who, it) ? it : null }
  async function handOver(who: string, it: string, give: () => void) {
    const e = engine!, n = run, a = actors.get(who); audio.play('give')
    const line = rooms.give(who, it); if (line) await speak(who, line); if (n !== run || e !== engine) return
    if (e.asks(it) && e.wait.k === 'want' && e.wait.who === who) { give(); wake(); return }
    if (e.present(who, it) && a) carry(a, it); a?.mood('glad'); refresh()
  }
  /** The board on the door still says closed: whoever stands at the glass knocks once, and the lamp shows it. Night 5 that is the inspector; the first night the clerk thinks of it (ui/guidance.ts). */
  function atSign() {
    signs.give()
    if (outside && atGlass(outside.id)) void outside.act?.('face')
    audio.play('put', { at: [0, 1.4, 3.6], in: 'shop', gain: 0.42 }); ui.caption('(a soft knock on the glass)', toward(0, 3.6)); void wait(0.12).then(() => audio.play('sign', { at: [-0.36, 1.6, 3.53], in: 'shop', gain: 0.5 }))
  }
  let undisturbed = false, due = false
  /** Nothing on the screen says what to do. If you stand about, the thing itself makes a small noise now and then. */
  let idle = 0, idleFor: unknown = null, waits = 0, feet = 0
  const FOG: Partial<Record<string, Sfx>> = { window: 'sizzle', water: 'pour', door: 'latch' }
  function nudge(dt: number) {
    undisturbed = false; if (resting()) { idleFor = engine!.wait; idle = 0; waits = 0; return } // nobody hurries whoever sits
    const w = engine!.wait, moved = player.walked !== feet, strolls = w.k === 'go' && moved; feet = player.walked // on the way there is no standing about
    const happening = busy || rooms.busy || cats.busy || meal.running || paused || speaking !== null || ui.modal || hands.busy || travelling || walking.size > 0 || document.hidden
    const ping = remind(asWait(engine!, 'use'), dt, happening || strolls || !!player.seat, settings.keys.scroll)
    if (ping) { ui.toast('note', ping); on({ e: 'save' }); if (isSign(w) && !signs.given) signs.give() }
    undisturbed = !happening && !moved && here?.id === 'shop'; if (isSign(w) && due && !(S().night === 1 && !signs.given) && outside && atGlass(outside.id)) atSign()
    if (w !== idleFor) { idleFor = w; idle = 0; waits = 0 }
    if (busy || rooms.busy || paused || speaking || ui.modal || !here || isSign(w) /* that has its own */ || !['use', 'go', 'talk', 'prep'].includes(w.k)) return
    if (w.k !== 'talk' && !strolls) waits += dt // how long one has stood about: the sign by the door goes by it
    const foggy = S().fx === 'fog' && here.id === 'street' && w.k === 'use' // in the fog the sounds are all there is to go by
    const bell = w.k === 'use' && w.spot === 'bicycle'; if ((idle += dt) < (foggy ? 3.5 : bell ? 6 : w.k === 'prep' ? 16 : 14)) return
    idle = foggy || bell ? 0 : -8; if (w.k === 'prep') slip.stir(reduced()); // a draught gets under the slip, and the lamp falls on it
    let at: THREE.Vector3 | undefined, sound: Sfx = 'door'
    if (w.k === 'talk') { const a = actors.get(w.who); if (!a) return; at = a.object.position; audio.voice(w.who, 'Hm.', mouth(a)) }
    else if (w.k === 'prep') { at = SLIP; sound = 'page' }
    else if (w.k === 'use') { const p = here.spots[w.spot]; if (!p) return; at = v3(p); sound = foggy ? FOG[w.spot] ?? 'put' : USE[w.spot] ?? 'put' }
    else at = hots.find((h) => h.id.startsWith('exit:') && h.label() !== null && !barred(h))?.at
    if (!at) return
    const hum = foggy && w.spot === 'postbox'
    if (hum) audio.voice('me', 'Hm, hm.', { at, in: 'street' })
    else if (w.k !== 'talk') audio.play(sound, { at, gain: 0.5 })
    ui.caption(hum ? '(somebody hums)' : w.k === 'talk' ? '(somebody says “Hm.”)' : (w.k === 'use' && !foggy ? AT[w.spot] : undefined) ?? NOISES[sound] ?? '(a knock on wood)', toward(at.x, at.z))
  }

  /** The heart of it: do what the story waits for, then ask it again. */
  async function flow() {
    const n = ++run, e = engine!, live = () => n === run
    let shown = '', asked = '', met = ''; sorting = false; speaking = null; refused = null; slipRead = false; about = 0
    while (live()) {
      // the story knows from the lane on where you are going; it only speaks of what is there once you can see it, or if you stand about
      if (grown && e.wait.k === 'go') { await reveal(grown, live); if (!live()) return }
      if (e.wait.k !== 'go') for (let i = 0; i < 120 && !world.arrived(); i++) { await wait(0.1); if (!live()) return }
      for (const f of queue.splice(0)) { await f(); if (!live()) return }
      refresh(); const w = e.wait
      { const there = firstGuest(); if (w.k !== 'go') { await there; if (!live()) return } }
      if (handlesAsked(w)) { // answered at the stand by the door, not from a list
        const at = 'handles/' + e.s.frames.map((f) => f.b + f.i).join(), ask = w as { who: string; text: string }; ui.clear(); shown = ''; labels()
        if (e.s.help?.step !== at) e.s.help = { step: at, clues: 0, shown: false, exits: [], failures: 0 }
        ui.want(ask.who, ask.text)
        if (asked !== at) { asked = at; await speak(ask.who, ask.text); if (!live()) return; spoke = performance.now() + 1800; if (sorting) { void handles() } }
        await new Promise<void>((r) => (wake = r)); continue
      }
      const inTin = crackersAsked(w); if (inTin) { ui.clear(); shown = ''; labels(); const ask = w as { who: string; text: string }; await tin(ask.who, ask.text, inTin, live); if (!live()) return; continue }
      if (w.k === 'say' || w.k === 'ask') {
        if (atGlass(w.who)) { player.glance(face(outside!), 1.4) /* from wherever one came in */; await knock(); if (!live()) return }
        if (w.who === '_' && (here?.id === 'shop' || here?.id === 'street')) { if (walking.size) { ui.clear(); hush = true; for (let i = 0; i < 28 && walking.size; i++) { await wait(0.12); if (!live()) { hush = false; return } } hush = false } }
        for (let i = 0; i < 30 && walking.has(w.who); i++) { const p = actors.get(w.who)?.object.position; if (p && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 4.4) break; ui.clear(); hush = true; await wait(0.12); if (!live()) { hush = false; return } } hush = false // nobody speaks from behind the door
        if (shown !== w.who) { await inOpen(w.who); if (!live()) return }
        const a = actors.get(w.who); gestures(w.text); a?.talk(true); if (shown !== w.who) { void turnTo(w.who); if (w.who === '_' && player.seat && here?.id === 'shop' && !paradeCard.going) { const c = company(); if (c) player.glance(above(c), 1.2) } } shown = w.who
        if (w.k === 'ask' && w.who === '_' && S().fx === 'stool' && here?.id === 'shop') { const p = here.spots.stool; if (p) player.glance(above(new THREE.Vector3(p[0], 1.2, p[2])), 2) } // the face of whoever sits there
        if (marching) {
          busy = true
          await marching.call(w.who, w.text)
          if (!live()) return
          busy = false
        }
        if (w.who !== '_') audio.voice(w.who, w.text, mouth(a))
        ui.prompt(null)
        const given = gifts.length
        if (w.k === 'say') { const said = ui.say(w.who, w.text); if (w.who === 'beto') toSandals(live, (top) => beto.again(top), 0.7); /* large text makes the box taller */ await said; if (!live()) return; a?.talk(false); if (given) labels(); e.next() } else { const answer = ui.ask(w.who, w.text, w.opts); if (w.who === 'beto') toSandals(live, (top) => beto.glance(top), 0.8); /* the choices make the box taller */ const i = await answer; if (!live()) return; a?.talk(false); if (given) labels(); e.choose(i) }
        continue
      }
      ui.clear(); shown = ''; labels()
      if (w.k === 'timer') { await wait(w.s); if (!live()) return; e.next(); continue }
      if (w.k === 'fx' && w.job) { // the one piece of work that belongs to this night: up to it, and the hands begin. Leaving off half way is done too
        busy = true; ui.prompt(null); if (w.job === 'sweep_snow') openFor = 99 // the door stands open while you sweep
        const [x, z, yaw, pitch, eye] = PREP[w.job]!, up = () => { player.glide(x, z, yaw, pitch); if (eye) player.seat = new THREE.Vector3(x, eye, z) /* down on your heels */ }
        up(); const gone = () => { if (live()) return false; openFor = 0; player.seat = null; return true } // back to the title before the hands began: the door shuts all the same
        await wait(w.job === 'sweep_snow' ? 1.1 : 0.7); if (gone()) return
        for (let i = 1; i < 30 && Math.abs(Math.sin((player.yaw - yaw) / 2)) + Math.abs(player.pitch - pitch) > 0.03; i++) { if (i % 9 === 0) up(); await wait(0.08); if (gone()) return } // the hands begin when you face the work, however far you had to turn
        await act(w.job); openFor = 0; if (eye) player.seat = null; if (!live()) return; e.next(); continue
      }
      if (w.k === 'fx') { wonder.event('fx:' + w.name); if (w.name === 'two') { audio.play('chimeBackward'); audio.mood('silence'); void wait(reduced() ? 0 : 2.8).then(() => { for (const f of under.splice(0)) if (n === run) f() }) } else if (w.name === 'train') { audio.play('train'); void wait(1.15).then(() => { if (n === run) player.glance(new THREE.Vector3(camera.position.x + 1.2, 1.5, camera.position.z - 5), 3) }) } else if (w.name === 'blackout') audio.play('microwave', { gain: 0.2 }); else if (w.name === 'stool' && here?.spots.stool) player.glance(v3(here.spots.stool), 2.5); if (w.name === 'parade') { parade(600); if (here?.id === 'hill') void friends() } else if (w.name === 'clear') paradeCard.stop(); busy = ['two', 'train', 'blackout', 'stool', 'parade'].includes(w.name); await look.fx(w.name as LookFx, reduced()); if (w.name === 'clear' && S().night === 10) await wait(1.5); /* back from 1978: look round first */ if (!live()) return; busy = false; e.next(); audio.mood(S().mood as Mood); continue }
      if (w.k === 'prep') {
        if (!slipRead) { await new Promise<void>((r) => (wake = r)); continue } // the shop first; the slip when you like
        refresh(); const byHand = () => S().night <= 2 || local.get('yonaka-byhand') === '1' // two nights by hand; after that you watch yourself do it, a second or so each
        player.settle(); free(); const ids = await ui.prep(); if (!live()) return; grab(); const own = byHand() // as it was chosen on the page just now
        const slip = ui.slip(ids)
        for (const [i, id] of ids.entries()) {
          const near1 = id === 'windows' ? [...actors.values()].find((a) => near(a) && Math.abs(a.object.position.x - 2.6) < 0.9 && a.object.position.z > 2.6) : undefined, sat = near1?.object.position.clone(); if (near1) void goTo(near1, [[at('stand', here!), 1.3]]) // whoever sits before the glass gets up for the cloth, and sits down again after
          busy = true; ui.prompt(null); const [x, z, yaw, pitch] = PREP[id]!; player.glide(x, z, yaw, pitch); await wait(0.6); if (!live()) return; slip.at(i, own)
          for (let k = 0; k < 20 && Math.abs(Math.sin((player.yaw - yaw) / 2)) + Math.abs(player.pitch - pitch) > 0.04; k++) { await wait(0.05); if (!live()) return } // the hands begin when you face the work: one that goes by itself was over before the head had come round
          watched = !own; const r = await act(id as HandAction, !own); watched = false; if (!live()) return
          // no job is dropped: the one you leave is done for you, and a watched one that is skipped is done
          if (!r && own) { slip.at(i, false); watched = true; await act(id as HandAction, true); watched = false; if (!live()) return }
          crossOff(S(), ids, i + 1); slip.done(i); if (near1 && sat) void goTo(near1, [[sat, 1.1]])
          if (!own) { await wait(0.35); if (!live()) return } // a moment to see it done
        }
        if (ids.length) { slip.end(); busy = true; player.glide(0.1, -2.45, Math.PI, 0); await wait(0.7); if (!live()) return; busy = false } e.doPrep(ids); continue
      }
      if (w.k === 'end') { await dawn(live); if (!live()) return; continue }
      if (w.k === 'over') { free(); playing = false; await epilogue(live); if (live()) void title(); return }
      if (w.k === 'go' && (w.place as Place) === 'hill' && S().place === 'stop' && S().shown.includes('train')) { await travel('hill'); continue }
      if (w.k === 'statues' && e.s.statues.every(Boolean)) { await wait(1.4); if (!live()) return; if (e.wait === w && e.s.statues.every(Boolean)) e.leaveStatues(); continue }
      const beat = e.s.frames.map((f) => f.b + f.i).join()
      if (w.k === 'want') { ui.want(w.who, w.text, w.sketch, w.alone); if (asked !== beat) { asked = beat; await speak(w.who, w.text); if (!live()) return; spoke = performance.now() + 1800 /* one who presses on after listening does not get it all again */; continue } settled() }
      if (w.k === 'talk' && met !== beat) { met = beat; void (async () => { while (live() && (walking.has(w.who) || busy)) await wait(0.12) /* not away from work in the hands */; const a = actors.get(w.who); if (live() && e.wait === w && a && !player.seat) void turnTo(w.who) })() }
      if (w.k === 'use' && w.spot === 'till' && here?.spots.till && met !== beat) { met = beat; player.glance(v3(here.spots.till), 1.8) } // the money is the first thing you see when you come in
      if (paradeCard.going && here?.id === 'shop' && (w.k === 'go' || (w.k === 'use' && w.spot !== 'window'))) paradeCard.last()
      await new Promise<void>((r) => (wake = r))
    }
  }
  /** Where you stand for each job, and where you look: x, z, yaw, pitch, and how high the eyes are when that is not standing. */
  const PREP: Record<string, [number, number, number, number, number?]> = { broth: [-1.3, -0.9, 0, -0.73], windows: [2.6, 2.35, Math.PI, -0.02], lanterns: [1.5, 0.2, Math.PI, 0.42], floor: [0, -0.2, Math.PI, -0.75], kettle: [2.75, -2.35, 0, -0.52],
    sweep_snow: [0, 2.42, Math.PI, -0.56], pour_flask: [-1.3, -0.9, 0, -0.73], turn_packets: [-2.3, 2.75, 0, -0.42], tap_dent: [0.1, -2.45, Math.PI, -0.75], draw_stool: [-1.9, -0.12, 0, -0.62, 1.02] }
  async function dawn(live: () => boolean) {
    const s = S(), n = s.night, name = titleOf(n); free(); busy = true; ui.prompt(null)
    const page = await Promise.race([printPage(tonightsPage()).catch(() => null), wait(2)]); if (!live()) return
    await ui.nightEnd(s, name, n < 14 ? (id) => { const ok = engine!.buy(id); if (ok) audio.play('stamp'); return ok } : undefined, page?.final); if (!live()) return
    if (n < 14) { grab(); await intoBed(live); if (!live()) return }
    await ui.wipe(true, n < 14); if (!live()) return
    lying = null; busy = false; if (n < 14) ui.visible(true)
    travelling = true; engine!.sleep(); travelling = false; queue = []
    if (engine!.wait.k === 'over') return // the paper stays over the picture until everybody stands in front of the shop
    await show(S().place as Place); await opening(live, false, true) // straight out of bed
  }
  /** Waits for you to get into bed. */ let bedtime: (() => void) | null = null
  /** Your head on the pillow: from where, how far, and what any key does. */
  let lying: { from: THREE.Vector3; turn: THREE.Quaternion; u: number; up: () => void } | null = null
  /** Low over the pillow, on your side, with the window to look at. */
  const PILLOW = new THREE.Vector3(-1.22, 0.42, -0.95), FROM_PILLOW = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -1.12, -0.16, 'YXZ'))
  async function intoBed(live: () => boolean) {
    player.glide(-0.15, -0.1, 1.45, -0.6); await wait(0.7); if (!live()) return
    busy = false; await new Promise<void>((r) => (bedtime = r)); if (!live()) return
    bedtime = null; busy = true; ui.prompt(null); ui.visible(false); hands.hold(null); audio.play('cloth')
    const calm = reduced(); if (calm) { await ui.wipe(true); if (!live()) return }
    const skipped = new Promise<void>((up) => { lying = { from: camera.position.clone(), turn: camera.quaternion.clone(), u: calm ? 1 : 0, up } })
    if (calm) { await ui.wipe(false); if (!live()) return }
    await Promise.race([skipped, wait(calm ? 0.8 : 3.4)])
  }
  /** Everybody for the photograph, sent for while you paint the last page, so nobody has to be waited for. */
  const gathering = new Map<string, Promise<Actor>>()
  function gather() { for (const k of Object.keys(S().stats)) { const id = k.split('.')[2]; if (k.startsWith('met.') && id && id !== 'beto' && !gathering.has(id)) { const p = loadActor(id); p.catch(() => gathering.delete(id)); gathering.set(id, p) } } }
  /** The last morning: everybody you served stands in front of the shop, somebody tells you how they are, and one photograph is taken. */
  let photo = false, snap: ((picture: string) => void) | null = null
  async function epilogue(live: () => boolean) {
    const s = S(), met = (id: string) => Object.keys(s.stats).some((k) => k.startsWith('met.') && k.endsWith('.' + id))
    ui.visible(false); hands.hold(null)
    s.phase = 'dawn'; s.weather = 'clear'; s.people = []; await show('street'); if (!live()) return
    look.grade('dawn', 'clear', 0.1); audio.mood('dawn')
    film = { from: new THREE.Vector3(0.5, 1.9, 12.6), at: new THREE.Vector3(0.35, 2.2, 2) } // a little low while the words are there, so they lie on the road and not on the front row
    // Four rows, the tall ones on the shop step and a bench. Each stands in the gap of the row in front, so every face is seen.
    const rows: [ids: string[], z: number, lift: number][] = [[['taxi', 'nurse', 'office', 'inspector', 'noppera', 'baker', 'urashima'], 3.9, 0.62], [['yamabiko', 'forgotten', 'clerk', 'crane', 'kitsune', 'student', 'singer'], 5.0, 0.26], [['futakuchi', 'granny', 'tanuki', 'lanternghost'], 6.2, 0], [['kappa', 'child', 'hitotsume', 'you', 'kasa', 'zashiki', 'teapot'], 7.4, 0]]
    const always = ['clerk', 'tanuki', 'forgotten']
    const there = rows.map(([ids]) => ids.filter((id) => id === 'you' || met(id) || always.includes(id))), aside = [0, 0, 0, 0]
    for (let k = 2; k >= 0; k--) aside[k] = (there[k]!.length % 2 ? 0 : 0.5) === ((there[k + 1]!.length % 2 ? 0 : 0.5) + aside[k + 1]!) % 1 ? 0.5 : 0 // half a place to the side, so nobody stands exactly behind somebody
    await Promise.all(rows.flatMap(([, z, lift], k) => { const here = there[k]!, gap = [1.02, 1.12, 1.16, 1.02][k]!; return here.map(async (id, i) => {
      const x = 0.35 + (i - (here.length - 1) / 2 + aside[k]!) * gap, at = new THREE.Vector3(x, lift, z - Math.abs(x) * 0.08)
      if (id === 'you') { frames.street.group.add(you.object); world.moved(you.object); you.object.position.copy(at); you.object.userData.eyesOpen = true; return }
      const a = await (gathering.get(id) ?? loadActor(id)).catch(() => null); gathering.delete(id); if (!a) return; if (!live()) { a.dispose(); return }
      Object.assign(a.object.userData, { reducedMotion: settings.reducedMotion, eyesOpen: true, solid: true }); a.object.position.copy(at); actors.set(id, a); into(a, 'street'); a.appear(1.2)
    }) })); if (!live()) return
    photo = true
    await ui.wipe(false); await wait(1.4)
    // the names, as at the end of a film; whoever is on the paper is glad about it
    const slow = film.from.clone(), names = credits(s, new Set(there.flat())); let k = 0
    const all = await ui.credits(names, live, (who) => { film?.from.copy(slow).add(new THREE.Vector3(0.1 * k, -0.01 * k, -0.035 * k)); k++; for (const id of who) { const a = actors.get(id); if (a) { a.mood('glad'); void wait(3).then(() => { if (actors.get(id) === a) a.mood('idle') }) } } })
    if (!live()) return; const called = all && await ui.credit({ text: shout }, live)
    if (!live()) return; film.at.y = 2.75; film.from.z -= 0.4; await wait(1.1); for (const a of actors.values()) a.mood('glad'); await wait(0.25)
    const picture = await new Promise<string>((done) => { snap = done }); audio.play('stamp'); await saves.finish(s, picture).catch(() => ui.toast('save', 'The photograph couldn’t be saved.')); if (!live()) return
    ui.flash(); await wait(1.3); if (!live()) return; if (called) { await ui.credit({ name: 'Yonaka Mart', shop: true }, live); if (!live()) return }
    await ui.ending(s, picture); if (!live()) return; await ui.wipe(true); photo = false; film = null
  }
  const titleOf = (n: number) => book.titles['n' + n] ?? ''
  async function opening(live: () => boolean, resumed = false, woke = false) { refresh(); await ui.nightCard(S().night, titleOf(S().night), resumed, woke); if (!live()) return; await ui.wipe(false); if (!live()) return; grab() }

  // the little parade on the hill, seen from the shop window or up close
  const paradeCard = await makeParade()
  /** One of them comes to the window. They count as somebody who is leaving, so whatever clears the street clears them too. */
  const lookIn = createLookIn({
    load: loadActor, there: (a) => leaving.has(a), leave: (a) => { if (leaving.delete(a)) gone(a) },
    enter: (a, at) => { a.object.userData.reducedMotion = settings.reducedMotion; leaving.add(a); into(a, 'street'); a.object.position.copy(at) },
    eye: () => (here?.id === 'shop' && !film && player.level < 0.5 ? (player.seat ?? new THREE.Vector3(player.pos.x, 1.55, player.pos.z)) : null),
    ground: (x, z) => world.built.get('street')?.ground.height?.(x, z) ?? 0, step: (at) => audio.step({ at, in: 'street', gain: 0.4 }),
  })
  // you, seen only in mirrors
  const you = await loadActor('you'); you.object.visible = false; frames.street.group.add(you.object)
  freeSight(player, camera, { scene, skip: (o) => o === camera || o === you.object || o === sky.object || [...actors.values(), ...leaving].some((a) => a.object === o), busy: () => !!film || hands.busy, still: () => reduced() || travelling || busy })
  const worn = you.object.getObjectByName('held'), eye = new THREE.Vector3(), own = camera.getObjectByName('hands')!
  let listing = false // while what has to be made ready is written down
  /** The mirror on the bedroom wall and the round one over the shop floor: only while one of them is in view do you breathe, and only while you look into it do you look back. */
  const GLASSES: Partial<Record<Place, [at: THREE.Vector3, near: number, within: number]>> = { room: [new THREE.Vector3(2.1, 1.3, 0.2), 2.6, 0.32], shop: [new THREE.Vector3(4.2, 2.5, 3.2), 5, 0.14] }, own0 = { missed: 0, into: 0, rest: 0, habits: 0, night: 0 }
  function mirrored(dt: number, t: number, eye: THREE.Vector3) {
    const m = own0, [at, near, within] = GLASSES[here!.id]!; m.rest = Math.max(0, m.rest - dt)
    const to = W.copy(at).sub(camera.position), off = to.angleTo(camera.getWorldDirection(ahead)); if (off > 1.15 && to.length() > 0.5) { m.missed += dt; m.into = 0; return }
    const s = S(), looks = playing && !ui.modal && off < within && to.length() < near; m.into = looks ? m.into + dt : 0; you.object.userData.looks = looks ? 1 : 0; you.object.userData.reducedMotion = settings.reducedMotion
    if (m.night !== s.night) { m.night = s.night; m.habits = m.rest = 0 }
    if (m.into > 0.6 && !m.rest && !reduced()) { // the first time the scarf, or the apron; later the hair, and a yawn when it is late
      const tidy = s.bag.includes('scarf') ? 'tidyscarf' : 'tidyapron', late = s.phase !== 'dusk' && s.phase !== 'evening'
      void you.act([tidy, late ? 'yawn' : 'tidyhair', late ? 'tidyhair' : tidy][m.habits++ % 3]!); m.rest = 6.5
    }
    you.update(dt + m.missed, t, eye); m.missed = 0
  }
  scene.onBeforeRender = ((_r: unknown, _s: unknown, cam: THREE.Camera) => { own.visible = cam === camera /* a mirror shows the whole of you, not the hands in front of the lens */; you.object.visible = listing || (cam === camera && photo) || (cam !== camera && playing && (here?.id === 'room' || here?.id === 'shop')) }) as typeof scene.onBeforeRender
  /** Every dawn: over to the window, and there they go. They keep coming until you move on. One of them looks in; nothing waits for that. */
  async function watchParade() {
    const n = run; if (grown) { await reveal(grown, () => n === run, true); if (n === run) { void lookIn.come(S()); void closer() } return }
    if (player.seat) { parade(600); void lookIn.come(S()); player.glance(new THREE.Vector3(2.4, 1.3, 8.5), 2.5); void closer(); return }
    busy = true; hands.hold(null); ui.prompt(null); await ui.wipe(true); if (n !== run) return
    player.stand(2.6, 2.35, Math.PI, -0.03); parade(600); void lookIn.come(S()); await ui.wipe(false); if (n !== run) return; busy = false; void closer()
  }
  /** Slowly a little nearer to the glass, by itself, until you take a step. Looking about stays yours. */
  async function closer() {
    const p = player.seat ?? player.pos, far = (player.seat ? 0.12 : 0.23) * (reduced() ? 0.4 : 1), x = p.x, z = p.z, began = performance.now(); let was = z
    for (let u = 0; u < 1 && paradeCard.going && p === (player.seat ?? player.pos) && p.x === x && p.z === was; ) { await nextFrame(); if (p.z !== was) return; u = Math.min(1, (performance.now() - began) / 5000); p.z = was = z + far * u * u * (3 - 2 * u) }
  }
  function parade(seconds: number) { const w = here!.id === 'hill' ? 'hill' : 'shop', o = paradeCard.object; paradeCard.start(w, seconds); o.matrixAutoUpdate = false; o.matrix = frames[w].group.matrix; o.userData.frame = frames[w]; o.matrixWorldNeedsUpdate = true; scene.add(o); world.moved(o) }

  /** On the last night the ones you know walk in it too, on your side of the road, each once and in order. The words call them, so a line and its picture arrive together. */
  const CALLS: Record<string, RegExp> = { hitotsume: /one-eyed/i, kappa: /kappa/i, lanternghost: /lantern/i, tanuki: /tanuki/i, futakuchi: /long-haired/i, urashima: /fisherman/i, child: /six small|yellow/i }
  let marching: { call(who: string, text: string): Promise<void>; finish(): Promise<void> } | null = null
  /** Up the steps from the town, on your side of the others, past the shrine and away behind the hut. `aside`: further to your side. */
  const road = (aside = 0) => [[-0.4, 13, 0.4], [-0.55, 9.8, 1], [-0.6, 4.4, 1], [-0.1, 1.5, 1], [0.55, -1, 0.8], [2.2, -3.7, 0.5], [4.6, -4.8, 0.3], [7.6, -5.7, 0.3]].map(([x, z, k]) => new THREE.Vector3(x! - aside * k!, z! > 10 ? -0.41 * (z! - 10) : here!.ground.height!(x!, z!), z! - aside * (z! < 0 ? 0.4 : 0)))
  /** `from`: the line a saved game goes on with; whoever was before it has already gone by. */
  async function friends(from = '') {
    const f = S().facts, named: Record<string, unknown> = { hitotsume: true, kappa: f.kappa_sharp, lanternghost: f.tanuki_pays, tanuki: f.tanuki_pays, futakuchi: f.futa === 'six', urashima: f.ura === 'told' || f.ura_kept } // the words name them, so they walk
    const n = run, place = here!, met = (id: string) => !!named[id] || Object.keys(S().stats).some((k) => k.startsWith('met.') && k.endsWith('.' + id)), live = () => n === run && here === place
    const ids = ['forgotten', 'clerk', 'hitotsume', 'kappa', 'lanternghost', 'tanuki', 'kitsune', 'futakuchi', 'granny', 'urashima', 'noppera', 'teapot', 'yamabiko', 'child'].filter((id) => (met(id) || ['forgotten', 'clerk', 'child'].includes(id)) && !S().people.some((p) => p.who === id)) // whoever watches from the hut is not in it as well
    const first = from ? ids.findIndex((id) => CALLS[id]?.test(from)) : -1; if (first > 0) ids.splice(0, first)
    let called = first > 0 ? 0 : 1, hurry = false, begun = -1, ready: () => void = () => {}
    const loaded = new Promise<void>((r) => (ready = r))
    marching = {
      async call(who, text) {
        ids.forEach((id, i) => { if (id === who || CALLS[id]?.test(text)) called = Math.max(called, i) })
        await loaded
        while (live() && begun < called) await wait(0.1)
      },
      async finish() { hurry = true; await loaded; while (live() && begun < ids.length - 1) await wait(0.12); await wait(0.9) },
    }
    // everybody is ready before the first one sets off, so nobody walks through anybody
    const cast = await Promise.all(ids.map((id) => loadActor(id).catch(() => null)))
    if (!live()) { ready(); for (const a of cast) a?.dispose(); return }
    for (const a of cast) if (a) { a.object.userData.reducedMotion = settings.reducedMotion; a.object.userData.solid = true; a.object.position.copy(road()[0]!); a.object.visible = false; leaving.add(a); into(a, 'hill') }
    ready()
    for (const [i, a] of cast.entries()) {
      // nobody sets off before the words have come to them; those who are not spoken of fall in behind the one before
      const awaited = !!CALLS[ids[i]!] || ids[i] === 'yamabiko'
      while (live() && awaited && i > called && !hurry) await wait(0.1)
      if (!live()) return
      begun = i; if (!a) continue
      const beside = i % 2 ? -0.25 : 0.55, /* the traveller walks on your side of Haru */ r = road(beside); a.object.position.copy(r[0]!); a.object.visible = true; a.appear(0.9)
      void (async () => { for (const p of r.slice(1)) { await a.goTo(p, 1.05); if (!live()) return } await a.vanish(1); leaving.delete(a); gone(a) })()
      // In two files, the next pair can join without walking through the pair ahead.
      await wait(hurry || called > i + 1 ? 0.62 : i % 2 ? 1.1 : 0.7)
    }
  }
  /** Your umbrella, behind everybody else. After that it gets light. */
  async function lastOfAll() {
    const n = run, place = here; paradeCard.last(); await marching?.finish(); marching = null; if (n !== run || here !== place) return
    const a = await loadActor('kasa'); if (n !== run || here !== place || !S().people.some((p) => p.who === 'kasa')) { a.dispose(); return }
    a.object.userData.reducedMotion = settings.reducedMotion; const r = road(0.2); a.object.position.copy(r[0]!); a.appear(0.9); actors.set('kasa', a); into(a, 'hill')
    look.grade('dawn', 'clear', 16); sky.set('dawn'); audio.weather('clear')
    await a.goTo(r[1]!, 1.3); await a.goTo(r[2]!, 1.3); void a.goTo(at('far'), 1.3).then(() => { if (n === run && here === place && actors.get('kasa') === a) player.glance(a.object.position.clone().setY(a.object.position.y + a.headHeight * 0.8), 1.2) }); await wait(0.5)
  }

  // ---- input -----------------------------------------------------------------------------------------------
  const keys = new Set<string>(), locked = () => document.pointerLockElement === canvas
  const grab = () => { if (!q.has('nolock') && !touched.pad /* lead: a controller never takes the pointer */ && !locked()) canvas.requestPointerLock?.()?.catch?.(() => {}) }
  let letGo = false // we let the mouse go ourselves: that is nobody leaving the game
  const free = () => { keys.clear(); if (locked()) { letGo = true; document.exitPointerLock() } }
  function doFocus() {
    if (!playing || ui.modal || busy || speaking || rooms.busy || cats.busy) return
    if (meal.running) { meal.press(); return }
    if (mayDrink()) { void drink(); return }
    if (offer()) return
    if (focus) focus.act()
    else if (S().help) S().help!.failures++
  }
  /** Talking to or giving something to whoever the player looks at. */
  const personAhead = () => {
    const w = engine!.wait, wanted = w.k === 'talk' || w.k === 'want' ? w.who : '', c = camera.position, level = Math.hypot(ahead.x, ahead.z) || 1e-3, way = Math.atan2(ahead.x, ahead.z); let best: string | null = null, low = 1
    for (const [id, a] of [...actors, ...[...seated].map((x) => [x.id, x] as const)]) {
      if (!near(a)) continue
      // a person is a tall shape, not a point: anywhere on them counts, from right in front of them to across the room
      const p = a.object.position, dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > (id === wanted ? 9 : 3.6)) continue
      const y = c.y + (ahead.y / level) * d, miss = y > p.y + a.height + 0.1 ? y - p.y - a.height - 0.1 : y < p.y - 0.1 ? p.y - 0.1 - y : 0
      const off = Math.max(0, turnBetween(Math.atan2(dx, dz), way) - Math.atan(0.3 / Math.max(0.15, d))) + Math.atan(miss / Math.max(0.3, d)), score = d < 0.35 ? 0 : off - (id === wanted ? 0.12 : 0) + d * 0.004
      if (off < 0.3 && score < low && world.sees(W.copy(p).setY(p.y + a.height * 0.7))) { low = score; best = id }
    }
    return best
  }
  /** Some ask from the dark, or are not to be seen at all. Then it is enough to hold something out. */
  const unseen = () => { const w = engine!.wait; return w.k === 'want' && (w.who === 'beto' || !actors.has(w.who)) }
  const byStool = () => { const p = here?.spots.stool; return !p || Math.hypot(p[0] - player.pos.x, p[2] - player.pos.z) < 2 }
  /** Something on a shelf right in front of you comes before the customer who happens to stand behind it. */
  const inTheWay = (h: Hot | null) => {
    const w = engine!.wait, a = w.k === 'want' && actors.get(w.who); if (!h || !a || h.id.startsWith('exit')) return false
    const to = W.copy(h.at).sub(camera.position), d = to.length(); return d < a.object.position.distanceTo(camera.position) - 0.7 && (!inHand() || to.angleTo(ahead) < 0.09)
  }
  /** Somebody who only sits there, with something to say. Not while something else is under the dot, or while you hold what another is waiting for. */
  const chatty = (who: string | null) => { const w = engine!.wait; if (atSitter(who)) return true; return !!who && !focus && !sleeps(who) && !(w.k === 'want' && inHand()) && ['use', 'go', 'want', 'talk'].includes(w.k) && who !== (w as { who?: string }).who && !walking.has(who) && !atGlass(who) && !!engine!.chat(who) }
  /** When the wish was last read out, and what was just turned down: a press too many neither has it read out again nor offers the same thing twice. */
  let spoke = -1e9, refused: { item: string; at: number } | null = null
  const settled = () => { if (refused && !refused.at) refused.at = performance.now() }
  const again = (it?: string) => (it ? refused?.item === it && performance.now() - (refused.at || Infinity) < 1200 : performance.now() - spoke < 1200)
  /** Night 4: somebody has dropped off in the window seat. A blanket can be laid over them, and that is all. */
  const sleeps = (who: string | null) => !!who && S().facts.asleep === who && actors.has(who)
  const covers = (who: string | null) => { const it = inHand(), a = who && sleeps(who) && actors.get(who); return !!a && !!it && ['blanket', 'cloth_woven'].includes(it) && !S().facts[who + '_blanket'] && Math.hypot(a.object.position.x - player.pos.x, a.object.position.z - player.pos.z) < 2.4 ? it : null }
  function cover(who: string, it: string) { const a = actors.get(who)!; engine!.present(who, it); audio.play('cloth'); carry(a, it); refresh() }
  /** The head goes down, and there it stays: time hardly passes for whoever is asleep, until they wake with a start. */
  let nodding: Actor | null = null, nods = 0
  function dozing(a: Actor, dt: number) {
    if (engine?.s.facts.asleep !== a.id || walking.has(a.id) || leaving.has(a)) { if (nodding === a) nodding = null; return dt }
    if (nodding !== a) { nodding = a; nods = 0; void a.act?.('doze') }
    nods += dt; return nods < 2.7 ? dt : dt * 0.004
  }
  /** Whoever sits by the window is not served across the shop: one carries it over. */
  const tooFar = (who: string | null) => { const a = who ? actors.get(who) : undefined, p = S().people.find((x) => x.who === who); return !!a && !!inHand() && here?.id === 'shop' && p?.spot === 'seat' && Math.hypot(a.object.position.x - player.pos.x, a.object.position.z - player.pos.z) > 2.4 }
  /** Whoever waits to be greeted, seen from too far away to talk to: they wave back. */
  const afar = (who: string | null) => { const w = engine!.wait; return !!who && !focus && w.k === 'talk' && who === w.who && !walking.has(who) && !atGlass(who) && !greets(who) && !wavedAt(who) }
  /** Once is enough, until you have been somewhere else. */
  let waved: { who: string; from: THREE.Vector3 } | null = null
  const wavedAt = (who: string) => { if (waved && player.pos.distanceTo(waved.from) > 1.5) waved = null; return waved?.who === who }
  function waveTo(who: string) {
    const a = actors.get(who)!, p = W.copy(a.object.position).setY(a.object.position.y + a.height + 0.12).project(camera)
    waved = { who, from: player.pos.clone() }; hands.wave(); void a.act?.('wave'); audio.voice(who, 'Hm.', mouth(a)); spoke = performance.now()
    ui.beside('(waves back)', 50 + 50 * p.x, 50 - 50 * p.y)
  }
  function offer() {
    if (inTheWay(focus)) return false
    const e = engine!, w = e.wait, who = unseen() && (!focus || atSandals()) && w.k === 'want' ? w.who : personAhead(), cloth = present(who)
    if (covers(who)) { cover(who!, covers(who)!); return true }
    if (sleeps(who) || (w.k === 'want' && who === w.who && tooFar(who))) return true
    if (w.k === 'talk' && cloth && !walking.has(who!)) { void handOver(who!, cloth, () => {}); return true }
    if (w.k === 'talk' && greets(w.who) && (who === w.who || (w.who === 'beto' && !focus))) {
      const word = rooms.word(w.who), n = run // something about a room in the tower comes first
      if (word) void speak(w.who, word).then(() => { if (n === run && e === engine) { e.talk(w.who); wake() } })
      else { e.talk(w.who); wake() }
      return true
    }
    if (afar(who)) { if (!again()) waveTo(who!); return true }
    if (w.k === 'want' && cloth && who !== w.who) { void handOver(who!, cloth, () => {}); return true }
    if (handlesAsked(w) && !focus && who === (w as { who: string }).who) { if (!again()) void speak(who, (w as { text: string }).text).then(() => { spoke = performance.now() }); return true }
    if (atSitter(who)) { sitting(sitter(who)!); return true }
    const chat = chatty(who) ? e.chat(who!, true) : null; if (chat) { void speak(who!, chat).then(wake); return true }
    if (w.k === 'want' && who && (who === w.who || w.who === 'forgotten')) {
      const it = inHand(); if (!it) { if (!actors.has(w.who)) return false; if (!again()) void speak(w.who, w.text).then(() => { spoke = performance.now() }); return true }
      if (again(it)) return true
      const give = () => {
        audio.play('give'); const taker = actors.get(w.who), served = e.s.served; e.offer(it); refused = e.s.served > served ? null : { item: it, at: 0 }
        if (e.s.served > served) {
          e.s.stats[`gave.${e.s.night}.${w.who}.${it}`] = 1 // for tonight's painting
          const h = taker?.object.userData.hand as [number, number] | undefined, floor = new THREE.Vector3(camera.position.x + (ahead.x / (Math.hypot(ahead.x, ahead.z) || 1)) * 1.15, 0.01, camera.position.z + (ahead.z / (Math.hypot(ahead.x, ahead.z) || 1)) * 1.15)
          if (taker && w.who !== 'beto') { carry(taker, it); given.set(taker, performance.now()) }
          else if (w.who === 'beto') { floor.copy(beto.gift(items[it]!.model ?? it)); laid.push({ place: here!.id, name: items[it]!.model ?? it, at: floor }); void dress(); player.glance(floor, 1.6) }
          const p = taker && w.who !== 'beto' ? taker.object.position.clone().add(new THREE.Vector3(0, Math.min(h?.[1] ?? 0.9, taker.headHeight * 0.75), 0)) : w.who === 'forgotten' ? v3(here!.spots.stool!) : floor; p.lerp(camera.position, taker && w.who !== 'beto' ? 0.12 : 0)
          wonder.event('give'); wonder.event(`give:${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`)
        } else if (taker && w.who !== 'beto' && hasProp(items[it]!.model ?? it)) carry(taker, it, 'tried') // they look at it, and hand it back (cast/taste.ts)
        if (w.who === 'forgotten' && !taker) player.glance(v3(here!.spots.stool!), 2)
      }
      if (w.who === 'forgotten' && !actors.has('forgotten') && !byStool()) { // carried over to the end of the counter first
        const n = run; busy = true; ui.prompt(null); void (async () => { player.glide(-0.95, 0.2, 0.75, -0.3); await wait(0.7); if (n !== run) return; busy = false; give(); wake() })(); return true
      }
      if (cloth) { void handOver(w.who, cloth, give); return true }
      give(); wake(); return true
    }
    return false
  }
  /** Three keys, each told once at the moment it is useful, and never again. E needs no lesson: every prompt starts with it. */
  const taught = new Set((local.get('yonaka-taught') ?? '').split(' ')); let lesson: string | null = null
  const learned = (what: string) => { if (!taught.has(what)) { taught.add(what); local.set('yonaka-taught', [...taught].join(' ')) } }
  /** When the walking was first told, and when the arrows were: those are for whoever has no mouse to look with. */
  let walkTold = 0, arrowsTold = 0, arrowed = false
  function teach() {
    if (!engine || taught.has('1')) return
    const w = engine.wait, k = settings.keys, n = keyName, time = performance.now(); let now: string | null = null
    const mouse = walkTold > 0 && moused > walkTold
    if (player.walked > 1.2 && (mouse || touched.pad || (arrowsTold && time - arrowsTold > 6000))) learned('walk')
    if ((lesson === 'scroll' || lesson === 'wheel') && w.k !== 'want') learned(lesson)
    if (!busy && !ui.modal && !speaking && w.k !== 'say' && w.k !== 'ask') now = !taught.has('walk') ? 'walk' : w.k !== 'want' ? null : !taught.has('scroll') ? 'scroll' : !taught.has('wheel') && inHand() ? 'wheel' : null
    if (now === 'walk') { walkTold ||= time; if (!touched.pad && (arrowsTold || (!mouse && (arrowed || time - walkTold > 8000)))) { arrowsTold ||= time; now = 'arrows' } }
    const plain = `${n(k.forward)} ${n(k.left)} ${n(k.back)} ${n(k.right)} to walk   ·   mouse to look`
    if (now !== lesson) { lesson = now; ui.tip(now === 'walk' && touched.pad ? 'Left stick to walk \nRight stick to look' : now === 'wheel' && touched.pad ? 'Ⓛ Ⓡ to change what you hold, or put it away' : now === 'walk' ? plain : now === 'arrows' ? `${plain},\u00a0or\u00a0${[k.turnLeft, k.turnRight, k.lookUp, k.lookDown].map((c) => ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' })[c] ?? n(c)).join('\u00a0')}` : now === 'scroll' ? `${n(k.scroll)} to open your scroll` : now === 'wheel' ? `Mouse wheel to change what you hold, or put it away   ·   ${row().indexOf(S().held) % POCKETS + 1} does too` : null) }
  }
  // night 4: the two of them went on through the wood, so their prints do too, from the end of the road to the bridge (pieces/outside.ts takes over there)
  const lane = new THREE.Group(); lane.visible = false; frames.street.group.add(lane)
  function wentAhead() {
    const s = S(), w = engine!.wait, on = playing && s.night === 4 && s.phase === 'break' && ((w.k === 'go' && w.place === 'bridge') || (s.shown.includes('tracks') && here?.id !== 'shop' && here?.id !== 'room'))
    if (on && !lane.children.length) {
      const way: [number, number][] = [[-6.7, 8.5], [-9.4, 8.55], [-11.9, 8.62], [-12.85, 9.5], [-13.4, 11.2], [-14.6, 11.95], [-16.6, 12], [-19.4, 12]]
      for (const [side, late] of [[1, 0.2], [-1, 0.5]] as const) lane.add(footprints(walked(way.map(([x, z], i) => { const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!], q = Math.hypot(b[0] - a[0], b[1] - a[1]), d = side * 0.3; return [x - ((b[1] - a[1]) / q) * d, z + ((b[0] - a[0]) / q) * d] as const }), 25, 0.56, 0.095, late).map((p) => ({ ...p, fade: 1 })), 'snow', () => 0.036))
      world.moved(lane)
    }
    lane.visible = on
  }
  /** Night 6: somebody you cannot see walks a little way behind you, or stands before you. His sandals can be seen (beto.ts). */
  const beto = createBeto({ camera, player, reduced, here: () => here, owned: () => engine?.s.owned ?? [], others: () => [...actors.values()].filter((a) => a.id !== 'beto' && near(a)).map((a) => a.object.position), step: (at, gain) => audio.step({ gain, at }), sees: (p) => world.sees(p), moved: (o) => world.moved(o) })
  /** Aiming at the sandals, or anywhere near them, with something he asked for: nothing behind them takes the word. */
  const atSandals = () => { const w = engine!.wait; return w.k === 'want' && w.who === 'beto' && beto.near(ahead) && !(focus && (focus.id.startsWith('exit') || focus.at.distanceTo(camera.position) < beto.distance() - 0.5)) }
  let lingers = 0; const inPlace = (p: { place?: string }) => (p.place ?? 'shop') === here?.id
  function followed(dt: number, t: number) {
    wentAhead()
    const s = engine!.s, line = speaking ?? engine!.wait, later = s.night > 6 && here?.id === 'shop', his = later && 'who' in line && line.who === 'beto'
    lingers = his ? 6 : lingers - dt // on later nights his sandals are there for as long as he has something to say, and a moment longer
    const on = playing && here?.id !== 'room' && (s.night === 6 ? s.phase === 'two' || s.phase === 'break' : later && (lingers > 0 || s.people.some((p) => p.who === 'beto' && inPlace(p))))
    beto.update(dt, t, s, on, line)
  }
  /** Big things are carried smaller than they were on the counter; a cup or a candle keeps its size, or it is lost in the hand. */
  const inTheirHand = (name: string) => { const k = presentationScale(name), size = propSize(name), long = k * Math.max(size.x, size.y, size.z); return name.startsWith('umbrella_') ? k : k * Math.max(0.65, Math.min(1, 0.125 / long)) }
  /** What you gave stays in their hand until they go. */
  function carry(a: Actor, item: string, as: 'gift' | 'tried' = 'gift') {
    if (a.id === 'beto') return // nobody to be seen: a cloth would hang round empty air
    if (a.id === 'kasa' && (item === 'candle' || item === 'matches')) return // it goes by the till and burns there: an umbrella of paper holds no candle
    const name = items[item]!.model ?? item
    if (as === 'gift' && (item === 'scarf' || ((item === 'blanket' || item === 'towel' || item === 'cloth_woven') && a.height < 1.9 && a.id !== 'taxi'))) { // cloth goes round them
      const cape = item !== 'scarf', g = cape ? drape(item === 'blanket' ? 'blanket' : 'towel') : new THREE.Group(); g.name = 'gift'; g.userData.worn = true
      if (item === 'scarf') { const w = wornScarf(0.115 * (a.headHeight / 1.5)); w.position.set(0, a.headHeight - 0.2 * (a.headHeight / 1.5), 0.03); g.add(w) } else if (item === 'cloth_woven') rooms.dyed(g)
      a.object.getObjectByName('gift')?.removeFromParent(); a.object.add(g); return
    }
    const h = a.object.userData.hand as [number, number], g = item === 'cloth_woven' ? rooms.cloth() : servedProp(name), k = item === 'cloth_woven' ? 1 : inTheirHand(name)
    a.object.getObjectByName(as)?.removeFromParent(); g.name = as; g.scale.setScalar(k); g.position.set(Math.min(h[0], 0.24), Math.min(h[1], a.headHeight * 0.62) - 0.04 - (name.startsWith('umbrella_') ? 0.48 : 0), 0.09); g.rotation.set(0.2, -0.3, 0); a.object.add(g)
  }
  /** Night 12: whoever tells about a thing has it in their hands meanwhile. */
  function holds(what: string, on: boolean) {
    const a = actors.get(what === 'cup' ? 'kitsune' : 'tanuki'); if (!a) return
    if (!on) a.object.getObjectByName('gift')?.removeFromParent(); else if (what === 'cup') carry(a, 'teacup_chipped')
    else { const h = a.object.userData.hand as [number, number], g = new THREE.Group(); g.add(foldedCloth()); g.name = 'gift'; g.position.set(Math.min(h[0], 0.24), Math.min(h[1], a.headHeight * 0.62) - 0.04, 0.09); g.rotation.set(0.5, -0.3, 0); a.object.getObjectByName('gift')?.removeFromParent(); a.object.add(g) }
  }
  const ahead = new THREE.Vector3(); let moused = -1e9
  /** Everything in the shop that nobody reaches through: posts, case ends, counter fronts. Looked up when one comes in or something new stands there. */
  let walls: Awaited<ReturnType<typeof sight>> | null = null, wallsOf = '', visits = 0
  function wallsNow() {
    if (here?.id !== 'shop') return undefined
    const key = [dressed.get('shop')?.key, S().fx === 'showa'].join(); if (key !== wallsOf && frames.shop.group.visible /* in the first moment after coming down it is still put out of sight as a whole: read then, there would be no walls, and that for the rest of the evening */) {
      wallsOf = key; const visit = visits, things = new Set(hots.map((h) => h.thing)), folk = () => [...actors.values(), ...leaving, ...callers.keys()]
      void sight(frames.shop.group, (o) => o === you.object || o === sign || o.name === 'goods as one' /* the goods again, for the view from the street */ || o.name === 'picture cards' /* who points at the card means what is behind it */ || things.has(o) || folk().some((a) => a.object === o), new THREE.Box3(new THREE.Vector3(-4.9, 0.3, -3.6), new THREE.Vector3(4.9, 2.3, 3.6))).then((f) => { if (visit !== visits) wallsOf = '' /* half of it was read from somewhere else */; else if (wallsOf === key) walls = f })
    }
    return walls ?? undefined
  }
  /** What you would take comes up a finger's breadth, and goes down again when you look away. */
  let offered: THREE.Object3D | null = null; const risen = new Map<THREE.Object3D, { y: number; k: number }>()
  function raise(dt: number) {
    if (offered && !risen.has(offered)) risen.set(offered, { y: offered.position.y, k: 0 })
    for (const [o, r] of risen) {
      const to = o === offered ? 1 : 0; r.k = reduced() ? to : r.k + (to - r.k) * (1 - Math.exp(-dt * 12))
      if (!to && r.k < 0.02) { o.position.y = r.y; risen.delete(o) } else o.position.y = r.y + 0.014 * r.k
    }
  }
  const strode = { far: 0, at: 0 }
  function aim() {
    camera.getWorldDirection(ahead)
    const all = [...hots, ...rooms.hots(), ...cats.hots(), ...scenes.hots(), ...(here?.id === 'shop' ? beside.hots() : [])] as Hot[]; for (const h of all) h.blocked ??= () => !world.sees(h.at) || (here?.id === 'shop' && behind(camera.position, h.at))
    if (here?.id === 'shop') for (const h of hots) if (h.id === 'spot:sign' || h.id === 'spot:backsoon') h.at.set(sign.position.x, sign.position.y - 0.2, 3.45) // where it really hangs, also with the door open
    // the middle of the bridge is a place to stand on, not a thing to look at: near it every way one looks is right
    const middle = here?.id === 'bridge' ? hots.find((h) => h.id === 'spot:water') : undefined; if (middle) { if (Math.abs(player.pos.x) < 0.85 && Math.abs(player.pos.z) < 4.6 /* on the planks, from either end */) middle.at.copy(camera.position).addScaledVector(ahead, 0.9); else middle.at.set(0, 0.75, 0.2) }
    const best = focus = aimAt(all, camera, ahead, focus?.id, here?.id === 'street' && S().shown.includes('stall') ? STALL_POT : [], engine!.wait.k === 'use' ? 'spot:' + (engine!.wait as { spot: string }).spot : engine!.wait.k === 'prep' ? 'spot:slip' : HOTSPOT, wallsNow())
    const w = engine!.wait, who = busy || ui.modal ? null : unseen() && (!best || atSandals()) && w.k === 'want' ? w.who : personAhead(); let text: string | null = best?.label() ?? null
    if (w.k === 'talk' && who === w.who && greets(w.who)) text = S().phase === 'dawn' ? 'Good morning' : 'Good evening'
    else if (w.k === 'want' && who && !inTheWay(best) && (who === w.who || w.who === 'forgotten')) { const it = inHand(), there = actors.has(w.who); text = it ? (again(it) ? null : there ? `${engine!.showing ? 'Hold up' : 'Give'} ${the(it)}` : w.who !== 'forgotten' ? `Put down ${the(it)}` : byStool() ? `Put ${the(it)} by the stool` : `Take ${the(it)} to the stool`) : there ? (again() ? null : w.text.startsWith('(') ? 'Look again' : 'Ask again') : text }
    if (!text && handlesAsked(w) && who === (w as { who: string }).who) text = again() ? null : 'Ask again'
    if ((!text || atSitter(who)) && chatty(who)) text = 'Talk'
    if (!text && afar(who)) text = again() ? null : 'Wave'
    if (meal.running) text = busy ? meal.verb : null; else if (mayDrink()) text = 'Drink'
    if (w.k === 'want' && who === w.who && tooFar(who)) text = null
    const cloth = sleeps(who) ? null : present(who); if (covers(who)) text = 'Lay the blanket'; else if (cloth && (w.k === 'talk' || who !== (w as { who?: string }).who)) text = `Give ${the(cloth)}`
    if (player.walked !== strode.far) { strode.far = player.walked; strode.at = performance.now() }
    let shut = barred(best) && text === best!.label()
    if (against && (against.w !== w || against.at.distanceTo(player.pos) > 0.5)) against = null
    if (shut && !against && performance.now() - strode.at < 700) text = null // not to somebody who just came in that way
    if (best?.id.startsWith('exit') && !shut && text === best.label() && performance.now() - moused < 9000) text = null // whoever looks about with the mouse just walks
    if (shut && text && w.k === 'use' && reading(w)) { text = w.spot === 'fax' ? 'Read the fax' : 'Read tonight’s page'; shut = false } // here, at the door: nobody is sent back for it
    if (!text && w.k === 'prep' && here?.id === 'shop' && W.set(sign.position.x, sign.position.y - 0.2, 3.45).sub(camera.position).length() < 2.6 && W.angleTo(ahead) < 0.16) { text = notYet(); shut = true } // looking at the sign before the jobs says why it does not turn yet
    if (against && !shut) { if (!text) { text = notYet(); shut = true } else if (!against.said && !best?.id.startsWith('exit')) ui.toast('note', whyShut(S(), asWait(engine!, 'want').wait)); against.said = true } // whatever one looks at while walking into it
    const guest = w.k === 'want' && who === w.who ? actors.get(who!) : undefined; if (guest) { // the note with their order keeps clear of their face
      const p = W.copy(guest.object.position).setY(guest.object.position.y + guest.headHeight), wide = (0.24 * 0.5) / Math.tan((camera.fov * Math.PI) / 360) / camera.aspect / Math.max(0.4, p.distanceTo(camera.position)); p.project(camera); ui.face(true, 0.5 + p.x / 2 - wide, 0.5 + p.x / 2 + wide)
    } else ui.face(w.k === 'want' && who === w.who)
    ui.prompt((busy && !meal.running) || cats.busy || rooms.busy || speaking || ui.modal || w.k === 'say' || (w.k === 'ask' && !handlesAsked(w)) ? null : text, !!who && text !== best?.label(), promptBelow(best, camera), shut)
    ui.purse(here?.id === 'shop' && !!here.spots.till && tillFrom.set(...here.spots.till).sub(camera.position).length() < 2.4 && tillFrom.angleTo(ahead) < 0.2)
    ui.shy(behindNote(best))
    offered = best?.id.startsWith('take:') && best.thing?.visible && !busy && !speaking && !ui.modal && text === best.label() ? best.thing : null
  }
  const tillFrom = new THREE.Vector3()
  /** Does what one looks at, or something else within reach on the same shelf, lie behind the note with the order, and is the other side free? */
  function behindNote(best: Hot | null) {
    const p = best && !best.id.startsWith('exit') && !best.id.startsWith('spot:') ? ui.notePlace() : null; if (!p) return false
    const covers = (h: Hot, p: readonly number[]) => { const d = h.at.distanceTo(camera.position), r = (h.id === 'oden' ? 0.35 : 0.08) / Math.max(0.3, d); if (d > h.reach + 0.3) return false; W.copy(h.at).project(camera); const x = 0.5 + W.x / 2, y = 0.5 - W.y / 2, k = 0.5 / Math.tan((camera.fov * Math.PI) / 360); return W.z < 1 && x + (r * k) / camera.aspect > p[0]! && x - (r * k) / camera.aspect < p[2]! && y + r * k > p[1]! && y - r * k < p[3]! }
    const lies = (p: readonly number[]) => covers(best!, p) || hots.some((h) => h.id.startsWith('take:') && covers(h, p))
    return lies(p) && !lies([1 - p[2], p[1], 1 - p[0], p[3]])
  }
  /** What somebody is waiting for is not put away by one slip of the finger. */
  let sure: { item: string; at: number } | null = null
  function putAway() {
    const e = engine!, item = e.returnable; if (!item) return
    if (e.asks(item) && !(sure?.item === item && performance.now() - sure.at < 5000)) { sure = { item, at: performance.now() }; ui.toast('note', `Somebody’s waiting for that. ${keyName(returnKey(settings.keys))} again puts it back.`); return }
    sure = null; e.putAway(); audio.play('put'); ui.toast('note', shelfItem(item) ? 'I’ll drop that off on the way.' : 'That one’s for my break.'); refresh()
  }
  const cycle = (d: number) => {
    const s = S(), all = row(), n = all.length
    if (!n) return
    ui.pockets()
    const next = all[s.bare ? (d > 0 ? 0 : n - 1) : all.indexOf(s.held) + d] // past either end lie empty hands
    if (next !== undefined ? choose(next) : stow()) audio.play('ui', { gain: 0.5 })
  }
  /** Where one stood and looked when one went to the title: a saved game opens there again. */
  function leftAt() { const s = S(), p = player.pos; local.set('yonaka-view', here && !player.seat && player.fits(p.x, p.z) && Math.abs(player.level - (here.ground.height?.(p.x, p.z) ?? 0)) < 0.1 ? JSON.stringify([s.night + s.phase + here.id, p.x, p.z, player.yaw, player.pitch]) : '') }
  function cameBack(): [number, number, number, number] | undefined { try { const [when, x, z, yaw, pitch] = JSON.parse(local.get('yonaka-view') || '[]'), s = S(); if (when === s.night + s.phase + s.place && [x, z, yaw, pitch].every(Number.isFinite)) return [x, z, yaw, pitch] } catch { /* then one starts at the door */ } return undefined }
  async function pause() { if (paused || !playing || ui.modal || lying) return; paused = true; free(); if (hands.busy) hands.cancel(); audio.pause(true); const r = await ui.pause(); audio.pause(false); paused = false; if (r === 'title') { leftAt(); await saves.store(structuredClone(S())).catch(() => {}); await ui.wipe(true); void title() } else grab() }
  async function scroll() {
    if (ui.modal || (busy && !job && !hands.busy) || speaking || rooms.busy) return
    const e = engine!, open = handlesAsked(e.wait)
    learned('scroll'); free(); audio.play('page')
    const show = await ui.guide(crackerWait(asWait(e, 'want')), job)
    grab()
    if (!show || e !== engine) return
    if (job || hands.busy) { ui.mark(50, 50); return }
    const target = open ? hots.find((h) => h.id === HOTSPOT)?.at : guidancePoint(e, hots.filter((h) => !barred(h)), who => {
      const a = actors.get(who)
      return a?.object.position.clone().add(new THREE.Vector3(0, a.headHeight, 0))
    })
    if (typeof target === 'string') {
      e.select(e.s.bag.indexOf(target)); refresh()
    } else if (target && !reduced()) player.glance(target, 1.4)
    else if (target) {
      // nothing turns by itself here: a ring on what is in view, else an arrow for the short way round
      const t = target.clone(), p = t.clone().project(camera)
      if (p.z <= 1 && Math.abs(p.x) < 0.85 && Math.abs(p.y) < 0.85) ui.mark(50 + 50 * p.x, 50 - 50 * p.y)
      else ui.point(() => { const d = W.copy(t).sub(camera.position), yaw = Math.atan2(-d.x, -d.z) - player.yaw; return { yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) - player.pitch } })
    } else ui.mark(50, 74)
  }
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || !playing) return
    if (e.code === 'Tab') e.preventDefault()
    if (ui.modal) return
    if (e.code.startsWith('Arrow') && !(walkTold && moused > walkTold)) arrowed = true
    if (lying) { if (!e.repeat) lying.up(); return }
    if (e.code === 'Escape') { if (hands.busy) hands.cancel(); else if (rooms.holding) rooms.cancel(); else void pause(); return }
    if (e.code === settings.keys.scroll && !e.repeat) { void scroll(); return }
    keys.add(e.code); if (!meal.running) quiet = 0
    if (busy && meal.running) { if (!e.repeat && [settings.keys.use, 'Enter', 'Space'].includes(e.code)) meal.press(); return }
    if (watched && [settings.keys.use, 'Enter', 'Space'].includes(e.code)) { if (!e.repeat) hands.cancel(); return }
    if (hands.busy) { if ((e.code === settings.keys.use || e.code === 'Space') && !e.repeat) hands.press(true); if (e.code === 'ArrowLeft') hands.wheel(-1); if (e.code === 'ArrowRight') hands.wheel(1); if (e.code === settings.keys.left || e.code === 'ArrowUp') hands.quarter(-1); else if (e.code === settings.keys.right || e.code === 'ArrowDown') hands.quarter(1); return }
    if (e.repeat) return
    if (rooms.holding && [settings.keys.use, 'Enter', 'Space'].includes(e.code)) { rooms.press(true); return }
    if (e.code === settings.keys.use || e.code === 'Enter') doFocus()
    else if (e.code === returnKey(settings.keys) && !busy && !speaking) {
      const returned = returnStock(engine!, focus?.id)
      if (returned) { audio.play('put'); ui.toast('item', 'Put back · ' + returned); refresh() }
      else putAway()
    }
    else if (/^Digit[1-8]$/.test(e.code)) { const all = row(), i = all[pocketStart(S().bare ? 0 : all.indexOf(S().held)) + Number(e.code[5]) - 1]; if (i === undefined) return; if (!S().bare && S().held === i) { if (stow()) audio.play('ui', { gain: 0.5 }) } else choose(i) }
  })
  addEventListener('keyup', (e) => { keys.delete(e.code); if (hands.busy && (e.code === settings.keys.use || e.code === 'Space')) hands.press(false); if ([settings.keys.use, 'Enter', 'Space'].includes(e.code)) rooms.press(false) })
  addEventListener('blur', () => { keys.clear(); rooms.press(false) })
  let drag = false
  canvas.addEventListener('mousedown', (e) => { if (e.button !== 0 || !playing || ui.modal) return; if (lying) return lying.up(); if (!locked()) { grab(); drag = true; if (!q.has('nolock') && !hands.busy) return } if (!meal.running) quiet = 0; if (busy && meal.running) meal.press(); else if (watched) hands.cancel(); else if (hands.busy) hands.press(true); else if (rooms.holding) rooms.press(true); else doFocus() })
  addEventListener('mouseup', () => { drag = false; rooms.press(false); if (hands.busy) hands.press(false) })
  addEventListener('mousemove', (e) => { if (!playing || ui.modal || !(locked() || drag) || performance.now() - caught < 200) return; const m = Math.max(-200, Math.min(200, e.movementX)), k = Math.max(-200, Math.min(200, e.movementY)); if (hands.busy) hands.move(m * settings.sensitivity, k * settings.sensitivity); else { player.turn(m, k, settings); if (Math.abs(m) + Math.abs(k) > 2) moused = performance.now() } })
  addEventListener('wheel', (e) => { if (!playing || ui.modal || e.defaultPrevented) return; if (hands.busy) hands.wheel(Math.sign(e.deltaY)); else if (engine!.wait.k !== 'ask' && engine!.wait.k !== 'say') cycle(Math.sign(e.deltaY)) }, { passive: true })
  let wasLocked = false, caught = -1e9 // the first moves after the pointer is caught tell where it was on the page, not where one looks
  document.addEventListener('pointerlockchange', () => { const l = locked(); if (l && !wasLocked) caught = performance.now(); if (wasLocked && !l && !letGo && playing && !ui.modal && document.hasFocus()) void pause(); wasLocked = l; letGo = false })
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; lens(); size(); look.resize() })
  player.onStep = () => audio.step({ gain: 0.5 })
  // lead: a controller (pad.ts) presses the keys above; only its sticks come in here
  const pad = createPad({
    settings, playing: () => playing, page: () => ui.modal, seated: () => !!player.seat, pause: () => void pause(),
    work: () => !hands.busy ? null : watched ? 'watch' : !job ? 'turn' : job === 'oden' || job === 'rice' ? 'choose' : 'stroke',
    stops: () => hands.busy || !!rooms.holding || !!lying,
    look: (x, y) => { player.turn(x, y, settings); moused = performance.now() }, move: (x, y) => hands.move(x, y),
    changed: () => { lesson = null }, pressed: () => { if (playing) void audio.start().catch(() => {}) },
  })

  // ---- title and frame -------------------------------------------------------------------------------------
  let titleView = true, sharp: Promise<void> = Promise.resolve()
  async function title(day?: State) {
    ++run; playing = false; busy = false; speaking = null; travelling = false; queue = []; grown = null; film = null; bedtime = null; lying = null; photo = false; snap = null; doorway = null; overRoad = null; gifts = []; laid = []; marching = null; meal.stop(); ui.resting(false); scenes.reset(); free(); ui.clear(); ui.visible(false); hands.hold(null); if (hands.busy) hands.cancel(); rooms.reset(); cats.reset(); beto.reset()
    // A browser that keeps no saves still has a shop to open. What could not be read is not cleared away either.
    let shelf = true; const old = await saves.load().catch((e) => { console.warn('no saves', e); shelf = false; return null }); engine = new Engine(book, old ? structuredClone(old) : fresh()); const keep = engine.s
    engine = new Engine(book, { ...fresh(), rooms: keep.rooms, night: keep.night }); titleView = true
    await show('street'); look.grade('dusk', 'rain', 0.1); sky.set('dusk', true); audio.place('title'); audio.mood('title'); if (!day) await ui.wipe(false); hangAhead(day ?? old) /* the prints on your wall, while the title is up */
    const resume = day ?? await ui.openBook(old)
    if (!day) await Promise.race([audio.start().catch(() => {}), ...(touched.pad ? [wait(0.5)] : []) /* lead: a browser may not take a controller for a hand, and then this never ends */]); vols(); if (!day) await ui.wipe(true); await Promise.race([sharp, wait(4)]) /* the title came up with small pictures; on a slow line they get sharp a little later */; titleView = false
    if (!resume && shelf) await saves.clear().catch((e) => console.warn('not cleared', e))
    engine = new Engine(book, resume ?? fresh(Number(q.get('night')) || 1), on); travelling = true; engine.run(); if (!resume && q.has('skip')) skipTo(engine, q.get('skip')!); travelling = false; queue = S().phase === 'dawn' && S().place === 'shop' && S().shown.includes('parade') && engine.wait.k !== 'go' ? [watchParade] : []
    if (S().fx && S().fx !== 'two') void look.fx(S().fx as LookFx, true)
    if (S().place === 'tower' && !openRooms(S().rooms).length) S().place = 'room'
    const view = resume && !day ? cameBack() : undefined; await show(S().place as Place); if (view && player.fits(view[0], view[1])) player.stand(...view); if (S().fx && S().fx !== 'two') wonder.event('fx:' + S().fx); if (S().shown.includes('seated') && S().place === 'shop') sit(S().facts.resting === S().night); if (S().shown.includes('dish') && S().place === 'shop' && !S().facts.dish_eaten) queue.push(served) /* left before the bowl was empty */; playing = true; ui.visible(true); const n = run
    if (S().photoPending) { void flow(); return }
    if (S().fx === 'parade' && S().place === 'hill' && engine.wait.k !== 'fx') { parade(600); const p = here!.spots.stump!, beside = [[0.9, 0.7], [0.9, 0], [0, 0.9], [-0.9, 0.7]].find(([x, z]) => player.fits(p[0] + x!, p[2] + z!)); if (beside) player.stand(p[0] + beside[0]!, p[2] + beside[1]!, 0, 0) /* where you get up again */; player.seat = new THREE.Vector3(p[0], 1.15, p[2]); player.glance(new THREE.Vector3(0.6, 1.5, 1.5), 0.1); if (daybreak() || S().people.some((p) => p.who === 'kasa')) paradeCard.hide(); /* everybody has passed */ else { const from = engine.wait.k === 'say' ? engine.wait.text : ''; queue.push(async () => { void friends(from) }) } }
    busy = true // whoever presses E before the story runs would wait for ever: what they began belongs to a run that is over
    await opening(() => n === run, !!resume && (S().phase !== 'dusk' || S().place !== 'room' || (S().frames[0]?.i ?? 0) > (S().night === 5 && S().place === 'room' ? 5 : 4))); if (n !== run) return; busy = false; void flow()
  }
  // "Save and go to title", chosen on a pause page that lay over "Before opening"
  addEventListener('ym:leave', async () => { if (!playing) return; leftAt(); await saves.store(structuredClone(S())).catch(() => {}); await ui.wipe(true); void title() })
  const mirror = shopMirror(renderer, scene, camera, world.shopOnly)
  const timer = new THREE.Timer(); let calls = 0, tris = 0; renderer.info.autoReset = false
  const frame = () => {
    if (ui.modal && locked()) free() // a page always needs the mouse pointer
    timer.update(); const dt = Math.min(0.1, timer.getDelta()), t = timer.getElapsed(); pad.read(dt) // lead: pad
    if (titleView) { camera.position.set(3.4 + Math.sin(t * 0.13) * 0.35, 1.6, 13.2); camera.lookAt(-0.5 + Math.sin(t * 0.1) * 0.3, 5.1, 0) }
    else if (film) { drift.copy(film.from); if (!photo) drift.x += Math.sin(t * 0.3) * 0.3; camera.position.lerp(drift, camera.position.distanceTo(drift) > 2 ? 1 : 1 - Math.exp(-dt * 0.8)); camera.lookAt(film.at) }
    else if (lying) {
      lying.u = Math.min(1, lying.u + dt / 2.5); const k = lying.u * lying.u * (3 - 2 * lying.u)
      camera.position.lerpVectors(lying.from, PILLOW, k); camera.quaternion.slerpQuaternions(lying.turn, FROM_PILLOW, k)
    } else if (!paused) {
      const still = !playing || ui.modal || (busy && !player.following) || rooms.busy || cats.busy || (engine?.wait.k === 'ask' && !handlesAsked(engine.wait)), K = settings.keys, d = (c: string) => (keys.has(c) ? 1 : 0)
      const arrow = (c: string) => (Object.values(K).includes(c) ? 0 : d(c)) // an arrow that has been given a job of its own does not walk as well
      const move = still ? { x: 0, z: 0 } : { x: d(K.right) + arrow('ArrowRight') - d(K.left) - arrow('ArrowLeft') + pad.x, z: d(K.back) + arrow('ArrowDown') - d(K.forward) - arrow('ArrowUp') + pad.z /* lead: pad */, turn: d(K.turnLeft) - d(K.turnRight), look: d(K.lookUp) - d(K.lookDown) }
      if (player.seat && !busy && (move.x || move.z) && engine?.wait.k !== 'say') { player.seat = null; meal.stop(); if (engine) engine.s.shown = engine.s.shown.filter((x) => x !== 'seated') }
      if (here?.id === 'shop' && engine) underfoot(player.ground.solid, engine.s.owned, player.pos.x, player.pos.z)
      forTheStreet.update(engine?.s.owned ?? [], titleView || !!film, here?.id === 'street' ? player.ground.solid : undefined, player.pos.x, player.pos.z)
      leaning(dt); player.update(dt, t, move, settings); if (playing && engine) { if (!ui.modal) rooms.update(dt, t, { x: player.pos.x, y: player.level, z: player.pos.z }); if (rooms.carrying !== load) refresh(); atRest(dt, t); aim(); raise(dt); teach(); followed(dt, t); nudge(dt) }
    }
    crossing(); ways(dt); if (!paused) cats.update(dt, t, playing && !titleView && !film)
    keepOff(sign.position.x)
    morning.value += ((engine?.s.phase === 'dawn' && !titleView ? 1 : 0) - morning.value) * (1 - Math.exp(-dt * 0.6))
    { const w = engine?.wait, on = playing && w?.k === 'use' && w.spot === 'sign' && w === idleFor && !busy, goal = on ? (reduced() ? 0.45 : 0.45 + 0.1 * Math.sin(t * 1.7)) /* so that CLOSED can still be read */ + 0.32 * signs.light : 0; due = signs.update(paused ? 0 : dt, playing && w ? w : null, undisturbed)
      below.update(playing && S().night === 1 && S().phase === 'dusk' && S().place === 'room', dt, t, playing && S().phase !== 'dawn' && S().fx !== 'blackout'); if (!paused) world.cloth(dt, reduced())
      candle.update(here?.id === 'shop' && ['candle', 'blackout'].includes(S().fx ?? ''), t, reduced(), camera.position)
      lure.value += (goal - lure.value) * (1 - Math.exp(-dt * 1.6)); if ((lamplight.visible = lure.value > 0.01)) lamplight.position.set(sign.position.x, sign.position.y - 0.2, sign.position.z - 0.05)
      if (here?.id === 'shop') { if (playing && w?.k === 'prep' && !paused) about += dt; slip.update(dt, t, playing && !!engine && slipLies()); if (!paused && passerby.update(dt, t, playing && (S().night > 1 || signs.given > 0) && isSign(w) && !(outside && atGlass(outside.id)) /* that place is taken */, { knock: due && (S().night > 1 || signs.given > 0), calm: undisturbed, night: S().night, still: reduced() })) atSign() } }
    { const d = turned - sign.rotation.y; sign.rotation.y += d * (1 - Math.exp(-dt * 5)); sign.rotation.z = 0.05 * Math.sin(t * 7) * Math.min(1, Math.abs(d)) + signs.shake(reduced()); sign.position.set(-0.36 - doorState.value * 0.7, 1.78, 3.531) }
    if (engine && !held) showers(paused ? 0 : film ? Infinity : dt)
    look.standing(world.standing(titleView)); world.cull(wonder.alone, everything); ear.matrixWorld.multiplyMatrices(worldToStreet, camera.matrixWorld); if (here) audio.listen(ear, 'street', { door: doorState.value, aboard: wonder.alone }); look.update(dt, t); sky.update(dt); sky.object.position.copy(camera.position)
    if (here) {
      const l = look.lights, s = engine?.s, soft = 1 - Math.exp(-dt * 0.5)
      const lamp = !s || weatherAt('hill', s) !== 'snow' || s.facts.yama === 'lamp' ? 1 : 0; hutLit.value += (lamp - hutLit.value) * (1 - Math.exp(-dt * 1.6))
      castLight.set(l, morning.value, s?.fx === 'candle', dt); holdUp(s && engine ? inHand() ?? null : null, camera.position, ahead); byCandle(here.id === 'shop' ? actors.values() : [])
      power.value += ((s?.fx === 'blackout' || s?.fx === 'candle' ? 0.04 : 1) - power.value) * (1 - Math.exp(-dt * 9))
      for (const p of PLACES) { const f = frames[p], w = indoors(p) ? 0.8 : 0.35, white = s && w < 0.5 && weatherAt(p, { ...s, phase: 'night' }) === 'snow' /* it still lies there in the morning */ ? (p === 'hill' && s.facts.gave === 'soup_flask' ? 0.62 : 1) : 0; f.snow += (white - f.snow) * (jumped || blanket ? 1 : soft); f.tint.setRGB(l.cool[0] * (1 - w) + l.warm[0] * w, l.cool[1] * (1 - w) + l.warm[1] * w, l.cool[2] * (1 - w) + l.warm[2] * w); if (!indoors(p)) f.tint.multiplyScalar(1 + 0.8 * morning.value) }
      blanket = false; audio.still(!!s?.facts.clock_stopped && !titleView); if (s) begins.update(paused ? 0 : dt, t, s, engine!.wait, here.id, playing && !titleView && !film, look)
      for (const p of ['shop', 'room'] as const) frames[p].tint.multiplyScalar(0.22 + 0.78 * begins.lamps(p))
      upstairs += ((here.id === 'room' ? 1 : 0) - upstairs) * (1 - Math.exp(-dt * 1.5)) // the small bedroom window needs more of it to look like morning
      deep += ((here.id === 'shop' ? 1 - THREE.MathUtils.smoothstep(player.pos.z, -1.4, 2.2) : 0) - deep) * (1 - Math.exp(-dt * 1.5)) // and so do the panes of the shop, seen from behind the counter
      const day = (p: Place, c: number[]): [number, number, number] => { const m = indoors(p) ? 0 : morning.value * (1 + 1.1 * upstairs + 1.2 * deep); return [c[0]! * (1 + SUNUP[0] * m), c[1]! * (1 + SUNUP[1] * m), c[2]! * (1 + SUNUP[2] * m)] }
      for (const b of world.built.values()) { b.lights.cool.value.setRGB(...day(b.id, l.cool)); const on = begins.lamps(b.id); b.lights.warm.value.setRGB(l.warm[0] * on, l.warm[1] * on, l.warm[2] * on); b.update(dt, t) }
      for (const m of world.mixes) { m.lights.cool.value.setRGB(...day(m.of, l.cool)); const on = begins.lamps(m.of); m.lights.warm.value.setRGB(l.warm[0] * on, l.warm[1] * on, l.warm[2] * on) }
      const stop = world.built.get('stop'); if (stop?.train && s) roll(stop.train, s.shown.includes('train') || (engine!.wait.k === 'use' && engine!.wait.spot === 'train'), dt)
    }
    beside.update(paused ? 0 : dt); ready.update(paused ? 0 : dt, t, engine?.s, camera.position, ahead, (who) => (S().people.some((p) => p.spot === 'stand2') ? 0 : SIDE[who] ?? 0))
    scenes.update(paused ? 0 : dt, playing && !titleView && !film) // after the light of the hour, before anybody is drawn in it
    if (photo) { you.update(dt, t, camera.position); if (worn) worn.visible = !!engine?.s.bag.includes('scarf') }
    else if (here?.id === 'room' || here?.id === 'shop') {
      if (here.id === 'room') eye.set(4.3 - camera.position.x, camera.position.y, camera.position.z); else eye.set(4.2, 2.5, 3.2)
      if (you.object.parent !== frames[here.id].group) { frames[here.id].group.add(you.object); world.moved(you.object) } you.object.position.set(player.pos.x, player.level, player.pos.z); mirrored(dt, t, eye); if (worn) worn.visible = !!engine?.s.bag.includes('scarf')
    }
    mirror.update(here, actors.get('kitsune'))
    if (!paused) { hands.lower(!!speaking || cats.busy || engine?.wait.k === 'say' || (engine?.wait.k === 'ask' && !handlesAsked(engine.wait))); if (!ui.modal) hands.update(dt, t); for (const a of [...actors.values(), ...leaving, ...callers.keys()]) { const x = a.object.position.x, z = a.object.position.z; a.update(dozing(a, dt), t, eyeFor(a)); if (!film && !titleView && near(a)) player.makeWay(a.object.position, a.object.position.x - x, a.object.position.z - z, dt) } }
    if (!paused) { if (paradeCard.going) paradeCard.update(dt); lookIn.update(dt) }
    { const at = paradeCard.drum(); audio.parade(at && { at, in: paradeCard.where }) }
    if (drawer && here?.id === 'shop' && engine) { const w = engine.wait; drawer.update(paused ? 0 : dt, !closing && ((w.k === 'use' && w.spot === 'till' && !/^Open/.test(w.text)) || drawerOpen === engine.s.night), engine.s.night) }
    pieces.update(paused ? 0 : dt, t, reduced()); wonder.update(paused ? 0 : dt, t, camera, engine?.s); look.render(); if (snap) { const done = snap; snap = null; canvas.toBlob((b) => { if (!b) return done(canvas.toDataURL('image/webp', 0.9)); const r = new FileReader(); r.onload = () => done(r.result as string); r.readAsDataURL(b) }, 'image/webp', 0.9) } calls = renderer.info.render.drawCalls; tris = renderer.info.render.triangles; renderer.info.reset()
  }
  /** The night train comes in along the platform while you watch. Whoever loads the game later finds it standing there. */
  let rolled = 1, berth: number | null = null, stands = false
  function roll(train: THREE.Object3D, there: boolean, dt: number) {
    berth ??= train.position.x; if (there && !stands) rolled = here?.id === 'stop' && playing && !busy ? 0 : 1
    if (wonder.alone) { const h = hots.find((x) => x.id === 'spot:train'), at = here?.spots.train; if (h && at && here?.id === 'stop') h.at.set(...at) } // its door rides along with the player, also in a loaded game
    stands = there; train.visible = there; if (wonder.alone || rolled >= 1) return
    rolled = Math.min(1, rolled + dt / 3.2); train.position.x = berth - 48 * (1 - rolled) ** 2.4
  }
  /** Somebody in a place that is turned another way faces the player all the same. */
  const seenFrom = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
  function eyeFor(a: Actor) { const way = callers.get(a); if (way !== undefined) return seenFrom.copy(a.object.position).add(W.set(Math.sin(way) * 3, a.headHeight, Math.cos(way) * 3)); const turn = frames[stood.get(a) ?? 'street'].turn; if (!turn) return camera.position; a.object.getWorldPosition(W); return seenFrom.copy(camera.position).sub(W).applyAxisAngle(UP, -turn).add(W) }
  let everything = false, blanket = true, held = false
  await Promise.all([world.load('street'), world.load('shop'), world.load('room'), world.joinery(), audio.ahead()]); scenes.fit(world.built.get('shop')!.root)
  for (const b of world.built.values()) wonder.add(b)
  const nextFrame = () => new Promise((r) => requestAnimationFrame(r)) // three.js draws the scene once per browser frame; a second frame() in the same one shows nothing new
  /** Make the programs of these things ready in the background, for the picture itself and for the round mirror. Nothing has to be shown for it. */
  async function prepare(o: THREE.Object3D) {
    for (const [eye, target] of [[camera, undefined], [mirror.eye, mirror.target]] as const) {
      const hidden: THREE.Object3D[] = [], outside: THREE.Object3D[] = []; o.traverse((x) => { if (!x.visible) { x.visible = true; hidden.push(x) } if (x.frustumCulled) { x.frustumCulled = false; outside.push(x) } })
      const done = look.warm(o, eye, target); for (const x of hidden) x.visible = false; for (const x of outside) x.frustumCulled = true
      await done.catch((e) => console.warn('not made ready:', e)) // one after the other: three.js can only do one at a time
    }
  }
  const JOBS: HandWork[] = ['handles', 'oden', 'coffee', 'tea', 'windows', 'lanterns', 'floor', 'kettle', 'paint', 'rice', 'micro', 'broth', 'pour_flask', 'sweep_snow', 'turn_packets', 'tap_dent', 'draw_stool', 'hold_post']
  /** Shows everything there is, until the answer is called. */
  const all = () => {
    const tower = world.built.get('tower')?.rooms
    showers(); held = true; everything = true; world.cull(false, true); const rains = [...world.built.values()].flatMap((b) => b.rains), was = rains.map((r) => r.visible); for (const r of rains) r.visible = true
    tower?.all(true) // which rooms have a door does not change
    const kept: THREE.Object3D[] = []; scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; kept.push(o) } })
    return () => { for (const o of kept) o.frustumCulled = true; tower?.all(false); rains.forEach((r, i) => { r.visible = was[i]! }); held = false; everything = false; showers() }
  }
  const gpu = !!(renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend
  /** Makes the programs of all that is there now, seen or not, for the picture and for the mirrors. */
  async function programs() {
    mirror.hang(world.built.get('shop')!)
    for (const [eye, target] of [[camera, undefined], [mirror.eye, mirror.target]] as const) {
      // what has to be made is written down at once, so everything can go back before the next picture; the making itself goes on behind the game
      const back = all(), hidden: THREE.Object3D[] = [], aside: [THREE.Object3D, number][] = [], seen = new Set<string>()
      scene.traverse((o) => { if (!o.visible) { o.visible = true; hidden.push(o) } }) // what waits for its moment as well; none of this is drawn
      // mirrors and puddles are drawn in another format than the picture; of the things with the same paint and the same kind of shape one is enough for them. What mirrors itself is not seen in a mirror
      if (target) scene.traverse((o) => { const x = o as THREE.Mesh; if (!x.material || Array.isArray(x.material) || !o.layers.test(eye.layers)) return; const kind = kindOf(x); if (seen.has(kind) || reflects(x.material)) { aside.push([o, o.layers.mask]); o.layers.mask = 0 } seen.add(kind) })
      listing = true; const done = look.warm(scene, eye, target); listing = false; for (const [o, mask] of aside) o.layers.mask = mask; for (const o of hidden) o.visible = false
      back(); await done.catch((e) => console.warn('not made ready:', e))
    }
  }
  /** The rest comes while the title is up, and every material is made ready there, so no step on the way stutters. */
  async function readyAll() {
    trickle(() => (playing ? 120e3 : 600e3)) // 2 MB with a frame of 60 Hz while somebody walks, 10 before that; packing them is slower still
    sharp = sharpen((t) => renderer.initTexture(t)); while (!ui.modal && !playing) await wait(0.05) /* the title first */; if (gpu) await programs(); await cards.paint(renderer, look.warm).catch((e) => console.warn('no pictures on the cases:', e)); if (gpu) await prepare(cards.object); await sharp; // whoever begins at once wakes up in a room whose mirror was never drawn yet
    for (const p of PLACES) { if (p === 'tower') continue; const b = await world.load(p); if (!['street', 'shop', 'room'].includes(p)) { wonder.add(b, engine?.s); await dress() } }
    // every tower room that can still grow, and the stair to it. Loading them opens nothing
    const tower = finished.length ? await world.load('tower') : null; await tower?.rooms!.load(finished)
    // what was not packed goes over one at a time, so the title keeps moving
    for (const t of pictures) { if ((t as THREE.CompressedTexture).isCompressedTexture && !(t.mipmaps![0] as { data: Uint8Array }).data.length) continue /* it is there */; renderer.initTexture(t); await nextFrame() }
    if (gpu) await programs(); else { const back = all(); try { await nextFrame(); frame() } catch (e) { console.warn('not made ready:', e) } back() } // one real picture of everything, which also brings the textures over
    for (const o of [...wonder.waiting(), scenes.object]) await prepare(o)
    // people, what the hands do, and the set pieces: one at a time, so the title keeps moving
    for (const id of ['clerk', 'forgotten']) { const a = await loadActor(id).catch(() => null); if (a) { if (id === 'clerk') { const cape = drape('blanket'); cape.name = 'gift'; a.object.add(cape); a.update(0, 0, camera.position) } await prepare(a.object); a.dispose() } }
    if (!paradeCard.going) { paradeCard.start('shop', 0); await prepare(paradeCard.object); if (!paradeCard.object.parent) paradeCard.hide() }
    if (tower && finished.includes('lost')) for (const who of new Set(Object.values(cases).map((c) => c.who))) { const card = shadowCard(who, 1.4, 0.31); for (let i = 0; i < 20 && !card.children.length; i++) await wait(0.05); if (card.children.length) await prepare(card); (card.userData.free as (() => void) | undefined)?.() }
    for (const kind of ['snow', 'stone', 'wet'] as const) await prepare(footprints([{ x: 0, z: 0, a: 0, side: 1, fade: 1 }], kind, () => 0))
    for (const a of JOBS) { const o = hands.sample(a); if (!openings.pot.value) potFood(true) /* the sample emptied the pot, as the job does */; await prepare(o) }
    for (let o; (o = pieces.ahead(S())); ) { await prepare(o); await nextFrame() }
  }
  if ((renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend) await look.warm() // the first picture too: made ready side by side instead of one after the other
  // Never draw in the middle of making a program ready, and always to the screen: three.js r187 leaves its own target set in between
  await renderer.setAnimationLoop(() => { if (held || (renderer as unknown as { _precompilationState: unknown })._precompilationState) return; renderer.setRenderTarget(null); frame() })
  ;(window as unknown as Record<string, unknown>).__game = { /** For tools/game/marks-check.mjs: these people on their marks, at once. */ stage: async (night: number, phase: string, list: { who: string; spot: string }[]) => {
    const s = S(); Object.assign(s, { night, phase, place: 'shop' }); for (const a of [...actors.values(), ...leaving]) gone(a); actors.clear(); leaving.clear(); s.shown = night === 11 && phase === 'two' ? ['seated'] : []; s.people = structuredClone(list); await dress(); for (const p of s.people) await put(p.who, p.spot, false)
    return [...actors].map(([id, a]) => ({ id, object: a.object, height: a.height, headHeight: a.headHeight, spot: s.people.find((p) => p.who === id)?.spot, actor: a }))
  }, go: (p: Place, at?: [number, number, number]) => { S().place = p; return show(p, at) }, world, frame, look, rebase, renderer, hold: (on: boolean) => { held = on }, everything: (on: boolean) => { everything = on }, cross: (p: Place) => { here = world.built.get(p)!; world.cross(p); adopt(); wonder.enter(here, S(), true) }, get following() { return player.following }, work: (id: string) => { const a = PREP[id]; if (a) { player.stand(a[0], a[1], a[2], a[3]); player.seat = a[4] ? new THREE.Vector3(a[0], a[4], a[1]) : null } return act(id as HandAction) }, get state() { return engine?.s }, get wait() { return speaking ?? engine?.wait }, get place() { return here?.id }, get hand() { return engine && inHand() }, get focus() { return focus?.id ?? null }, get busy() { return busy || travelling || hush || rooms.busy || cats.busy }, pad, get playing() { return playing }, get modal() { return ui.modal }, /** Who looks in at the window now. */ get visitor() { return lookIn.who }, /** For tools/game/seen-check.mjs. */ greets, accepts: () => { const b = engine?.beat; return b?.t === 'want' ? b.takes.filter((t) => !t.stay && test(S(), t.cond)).flatMap((t) => t.items) : [] }, aim, things: () => hots.filter((h) => h.thing), get pose() { return [player.pos.x, player.pos.z, player.yaw, player.pitch] }, actors: () => [...actors].map(([id, a]) => [id, ...a.object.position.toArray()]), /** Who sits by the window, and where. */ sitters: () => [...seated].filter((a) => leaving.has(a)).map((a) => [a.id, ...a.object.position.toArray()]), cats: () => cats, scenes, hots: () => ([...hots, ...rooms.hots(), ...cats.hots(), ...scenes.hots(), ...(here?.id === 'shop' ? beside.hots() : [])] as Hot[]).filter((h) => h.label() !== null).map((h) => [h.id, ...h.at.toArray(), h.label()]), info: () => ({ calls, tris, backend: (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'webgpu' : 'webgl2' }), camera, player, /** For the look at one visit: the story goes on from here, with nobody in the shop. */ jump: (section: string) => { const b = 'n' + S().night, i = book.blocks[b]!.findIndex((x) => (x.t === 'call' && x.name === section) || (x.t === 'enter' && x.who === section)); engine!.s.people = []; void people(); engine!.s.frames = [{ b, i }]; engine!.s.greeted = null; engine!.run(); wake() }, gain: (i: string) => { engine!.gain(i, 0.8); refresh() }, epilogue: async () => { const n = ++run; playing = false; await ui.wipe(true); return epilogue(() => n === run) } }
  if (import.meta.env.DEV) (await import('./notes')).startNotes((on) => { paused = on; audio.pause(on) }) // the note key, before any box listens
  // "Go to a day": leave what is going on, as "Save and go to title" does, and open the book there
  const day = import.meta.env.DEV ? (await import('./days')).startDays(async (pick) => { if (hands.busy) hands.cancel(); if (playing) await saves.store(structuredClone(S())).catch(() => {}); ++run; playing = false; await ui.wipe(true); ui.unpause(); paused = false; audio.pause(false); void look.fx('clear', true); wonder.event('fx:clear'); await title((await pick()) ?? undefined) }) : undefined
  document.getElementById("msg")?.remove()
  await Promise.all([title(day), readyAll()]) // a model file that is missing stops the game with a clear line, here too
}

/** The round mirror over the shop floor. It is the one place where the fox lady's tail can be seen. */
function shopMirror(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, shopOnly: (sees: THREE.Frustum) => () => void) {
  const rt = new THREE.RenderTarget(320, 320, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera(88, 1, 0.2, 40), at = new THREE.Vector3(4.2, 2.5, 3.2), aim = new THREE.Vector3(0.2, 0.7, -0.8)
  cam.position.copy(at); cam.lookAt(aim); cam.position.addScaledVector(aim.clone().sub(at).normalize(), 0.1); cam.updateMatrixWorld()
  const m4 = new THREE.Matrix4(), sees = new THREE.Frustum(), view = new THREE.Frustum(), disk = new THREE.Sphere(at, 0.4)
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1)
  const d = positionPlace.sub(vec3(at.x, at.y, at.z)), bulge = d.div(0.56), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })
  const u = bulge.dot(vec3(right.x, right.y, right.z)).add(0.5), v = bulge.dot(vec3(up.x, up.y, up.z)).negate().add(0.5)
  m.colorNode = texture(rt.texture, vec2(u, v)).rgb.mul(vec3(0.9, 0.98, 0.98)).add(0.012)
  let n = 0
  return { eye: cam, target: rt, /** Puts the painted picture in the frame. */ hang(b: Built) { if (b.live.mirror) b.live.mirror.material = m }, update(b: Built | null, fox?: Actor) {
    const disc = b?.id === 'shop' ? b.live.mirror : undefined; if (!disc) return
    if (disc.material !== m) disc.material = m
    // it is only painted for somebody who has it in view, and at once when it comes into view
    if (!view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem).intersectsSphere(disk)) { n = 0; return }
    if (n++ % (fox ? 2 : 20)) return
    cam.coordinateSystem = renderer.coordinateSystem; cam.updateProjectionMatrix(); sees.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem)
    const old = renderer.getRenderTarget(), back = shopOnly(sees); disc.visible = false
    fox?.object.userData.reveal?.(true)
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old); disc.visible = true; back()
    fox?.object.userData.reveal?.(false)
  } }
}

/** Things that agree in this are drawn by the same program. */
const kindOf = (o: THREE.Mesh) => [(o.material as THREE.Material).uuid, o.type, (o as THREE.InstancedMesh).isInstancedMesh, o.renderOrder, !!o.geometry.index, o.matrixWorld.determinant() < 0, ...Object.entries(o.geometry.attributes).map(([n, a]) => { const w = a as THREE.InterleavedBufferAttribute; return [n, a.itemSize, a.normalized, a.array.constructor.name, w.isInterleavedBufferAttribute ? [w.data.stride, w.offset] : 0].join() })].join('|')
/** Does this paint draw the world a second time? */
function reflects(m: THREE.Material) {
  const seen = new Set<THREE.Node>(), todo = [(m as THREE.MeshBasicNodeMaterial).colorNode as THREE.Node | null]
  for (let n; todo.length; ) { if (!(n = todo.pop()) || seen.has(n)) continue; if ((n.constructor as unknown as { type?: string }).type === 'ReflectorBaseNode') return true; seen.add(n); for (const c of n.getChildren()) todo.push(c) }
  return false
}

type Step = { x: number; z: number; /** The way it points. */ a: number; side: 1 | -1; fade: number }
/** Somebody has walked along these points: left, right, left, each foot `apart` from the middle of the way, the last ones fainter. */
function walked(points: readonly (readonly [number, number])[], count: number, stride: number, apart: number, from = 0): Step[] {
  const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))), long = c.getLength()
  return Array.from({ length: count }, (_, i) => {
    const u = Math.min(1, (from + i * stride) / long), p = c.getPointAt(u), d = c.getTangentAt(u), a = Math.atan2(d.x, d.z), side = i % 2 ? 1 : -1
    return { x: p.x + Math.cos(a) * side * apart, z: p.z - Math.sin(a) * side * apart, a: a + side * 0.13 + 0.05 * Math.sin(i * 2.3), side, fade: 1 - 0.62 * Math.max(0, (i / (count - 1) - 0.35) / 0.65) }
  })
}
const soles = new Map<string, THREE.Material>()
/** One trail, flat on the ground and in one piece. `snow`: shoes, pressed in, as on the bridge (pieces/outside.ts). `stone`, `wet`: small bare feet. */
function footprints(steps: Step[], kind: 'snow' | 'stone' | 'wet', high: (x: number, z: number) => number, size = 1) {
  const at: number[] = [], shape: number[] = [], fade: number[] = [], index: number[] = [], w = 0.12, l = 0.2
  for (const [i, s] of steps.entries()) {
    const c = Math.cos(s.a), n = Math.sin(s.a), y = high(s.x, s.z), o = i * 4
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const X = u * w * size, Z = v * l * size; at.push(s.x + c * X + n * Z, y, s.z - n * X + c * Z); shape.push(u * s.side, v, i * 2 + (s.side > 0 ? 1 : 0)); fade.push(s.fade) }
    index.push(o, o + 2, o + 1, o, o + 3, o + 2)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('print', new THREE.Float32BufferAttribute(shape, 3)); g.setAttribute('fade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(index)
  let m = soles.get(kind); if (!m) soles.set(kind, (m = sole(kind)))
  const o = new THREE.Mesh(g, m); o.name = 'footprints'; o.renderOrder = 1; return o
}
/** The print itself, drawn in the shader: forward is +y, outwards is +x. */
function sole(kind: 'snow' | 'stone' | 'wet') {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), s = attribute<'vec3'>('print', 'vec3'), seen = attribute<'float'>('fade', 'float')
  const q = vec2(s.x.mul(0.12), s.y.mul(0.2)), crumb = mx_noise_float(vec3(q.mul(46), s.z)).mul(0.005).add(mx_noise_float(vec3(q.mul(17), s.z)).mul(0.006))
  const oval = (x: number, y: number, a: number, b: number) => q.sub(vec2(x, y)).div(vec2(a, b)).length().sub(1).mul(Math.min(a, b))
  const both = (a: ReturnType<typeof oval>, b: ReturnType<typeof oval>, join: number) => { const h = a.sub(b).abs().negate().add(join).max(0).div(join); return a.min(b).sub(h.mul(h).mul(join * 0.25)) }
  if (kind === 'snow') { // deepest under the ball of the foot; the wall it walks towards lies in shade, the snow is pushed up behind the heel
    const d = both(oval(0.004, 0.045, 0.05, 0.088), oval(-0.004, -0.077, 0.039, 0.05), 0.022).add(crumb), inside = smoothstep(0.009, -0.016, d), wall = smoothstep(-0.034, -0.004, d).mul(inside).mul(smoothstep(-0.1, 0.16, q.y)), rim = smoothstep(0.03, 0.01, d).mul(smoothstep(0, 0.01, d)).mul(smoothstep(-0.06, -0.17, q.y))
    m.colorNode = mix(vec3(0.3, 0.38, 0.48), mix(vec3(0.05, 0.085, 0.15), vec3(0.02, 0.036, 0.075), wall), smoothstep(0.012, 0, d)).mul(propTint); m.opacityNode = inside.mul(0.94).max(rim.mul(0.16)).mul(seen.mul(0.5).add(0.5))
  } else {
    let d = both(oval(0.004, 0.04, 0.046, 0.05), oval(-0.002, -0.078, 0.033, 0.042), 0.075)
    for (const [x, y, r] of [[-0.036, 0.108, 0.018], [-0.008, 0.119, 0.0135], [0.014, 0.112, 0.0125], [0.033, 0.099, 0.0115], [0.049, 0.081, 0.0105]] as const) d = d.min(oval(x, y, r, r * 1.2)) as typeof d
    const inside = smoothstep(0.005, -0.006, d.add(crumb.mul(0.6))), worn = smoothstep(-0.5, 0.35, mx_noise_float(vec3(q.mul(30), s.z.add(9)))).mul(0.4).add(0.6)
    const stone = kind === 'stone', dust = mix(vec3(0.27, 0.33, 0.34), vec3(0.5, 0.55, 0.52), worn)
    m.colorNode = (stone ? dust : mix(vec3(0.1, 0.15, 0.19), vec3(0.24, 0.33, 0.38), worn)).mul(propTint); m.opacityNode = inside.mul(worn).mul(stone ? 0.86 : 0.85).mul(seen)
  }
  return m
}
/** An open umbrella on its side on the floor, resting on its rim and its handle. */
function openUmbrella() {
  const parts: THREE.BufferGeometry[] = [], R = 0.44, H = 0.17, L = 0.8, blue = new THREE.Color('#2f5d86'), dark = new THREE.Color('#24456b'), pale = new THREE.Color('#d9cba6'), c = new THREE.Color()
  const add = (g: THREE.BufferGeometry, tone: (x: number, y: number, z: number) => THREE.Color) => { const p = g.attributes.position!, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) tone(p.getX(i), p.getY(i), p.getZ(i)).toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); parts.push(g.index ? g.toNonIndexed() : g) }
  const cloth = new THREE.PlaneGeometry(1, 1, 64, 8), p = cloth.attributes.position!
  for (let i = 0; i < p.count; i++) { const t = (p.getX(i) + 0.5) * Math.PI * 2, u = 0.5 - p.getY(i), sag = Math.abs(Math.sin(t * 4)), r = R * u * (1 - 0.07 * sag * u); p.setXYZ(i, Math.cos(t) * r, -H * u * u - 0.018 * sag * u * (1.4 - u), Math.sin(t) * r) }
  cloth.computeVertexNormals(); add(cloth, (x, _y, z) => { const r = Math.hypot(x, z) / R; return r > 0.86 && r < 0.93 ? c.copy(pale) : c.copy(Math.floor((Math.atan2(z, x) / Math.PI + 1) * 4) % 2 ? blue : dark).multiplyScalar(0.86 + 0.2 * r) })
  add(new THREE.CylinderGeometry(0.008, 0.008, L + 0.05, 8).translate(0, 0.05 - (L + 0.05) / 2, 0), () => c.set('#8c6a48'))
  add(new THREE.TorusGeometry(0.04, 0.012, 8, 16, Math.PI).rotateZ(Math.PI).translate(0.04, -L + 0.03, 0), () => c.set('#5a3526'))
  const g = new THREE.Group(), o = solid(mergeGeometries(parts)!, 0.0016), down = Math.atan2(R * 0.95, L - H); o.rotation.z = Math.PI / 2 - down; o.position.y = L * Math.sin(down) + 0.01; g.add(o); return g
}
