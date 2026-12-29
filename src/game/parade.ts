import * as THREE from 'three/webgpu'
import { decoded } from '../engine/decode'
import { attribute, float, mix, smoothstep, texture, time, uniform, varying, vec2, vec3, vec4, mx_noise_float } from 'three/tsl'
import { eyeIn } from '../engine/frame'
import { grounds, steps } from './parade-ground'
import { sheet, walkers } from './parade-walkers'

/** rows: metres to the right of the path, far row, middle, near. On the hill the near one is on their left and stays clear of the friends, who walk half a metre further on your side (game.ts, road).
 *  room: from and to so many metres down the road the far row goes this much further back. Before and after that two stone lanterns and some rocks stand in its way.
 *  rock: round these metres the middle and the near row step aside by so much, for a rock on the hill. */
export const routes = {
  // up the steps from the town, along the track, past the stump and the shrine, and away behind the hut. Whoever sits on the stump has them on the left hand of the walkers
  hill: { wide: 24, speed: 1.15, rows: [0.8, 0.3, -0.25], room: [0, 0, 0], rock: [0, 0, 0, 0], at: [[0, -2.25, 15.5], [0, -0.8, 12], [0.1, 0, 9.6], [0.3, 0, 7], [0.4, 0, 4.4], [0.9, 0.3, 1.7], [1.6, 0.62, -0.8], [3, 0.92, -3], [4.6, 1.05, -4.2], [6.7, 1.25, -5], [9, 1.6, -6.1], [12, 2.05, -6.7]] },
  // down the middle of the street, seen through the shop window
  shop: { wide: 15, speed: 1.3, rows: [-1.05, -0.05, 0.95], room: [0, 0, 0], rock: [0, 0, 0, 0], at: [[14, -0.15, 9.6], [5, -0.15, 9.2], [-5, -0.15, 9.2], [-14, -0.15, 9.6]] },
}
type Road = keyof typeof routes
export const curveOf = (where: Road) => new THREE.CatmullRomCurve3(routes[where].at.map((p) => new THREE.Vector3(...(p as [number, number, number]))))

// How everybody goes. tempo: steps a second; rock: how far they sway from foot to foot; rise: how much the body goes up and down; lean: forward.
type Gait = { tempo: number; rock: number; rise: number; lean: number }
const gaits: Record<string, Gait> = {
  giant: { tempo: 1.1, rock: 0.028, rise: 0.012, lean: 0.015 }, tengu: { tempo: 1.4, rock: 0.022, rise: 0.014, lean: 0.02 }, ogre: { tempo: 1.5, rock: 0.045, rise: 0.02, lean: 0.03 }, wall: { tempo: 1.2, rock: 0.04, rise: 0.008, lean: 0 },
  neck: { tempo: 1.6, rock: 0.03, rise: 0.014, lean: 0.02 }, palanquin: { tempo: 1.9, rock: 0.008, rise: 0.02, lean: 0 }, screen: { tempo: 2.2, rock: 0.045, rise: 0.012, lean: 0 }, badger: { tempo: 2, rock: 0.05, rise: 0.022, lean: -0.01 },
  moss: { tempo: 1.3, rock: 0.04, rise: 0.03, lean: 0 }, cart: { tempo: 3.1, rock: 0.006, rise: 0.006, lean: 0 }, snail: { tempo: 0.8, rock: 0, rise: 0.05, lean: 0 }, drift: { tempo: 0.5, rock: 0.03, rise: 0.025, lean: 0.03 },
  frog: { tempo: 2.3, rock: 0.04, rise: 0.04, lean: 0.03 }, cat: { tempo: 2.4, rock: 0.05, rise: 0.03, lean: 0 }, fish: { tempo: 2.3, rock: 0.045, rise: 0.02, lean: 0.03 }, umbrella: { tempo: 2.1, rock: 0.03, rise: 0.09, lean: 0.03 },
  lanternwalk: { tempo: 2.7, rock: 0.055, rise: 0.03, lean: 0.02 }, broom: { tempo: 3, rock: 0.06, rise: 0.025, lean: 0.04 }, imp: { tempo: 3.4, rock: 0.05, rise: 0.035, lean: 0.07 }, kettle: { tempo: 3.9, rock: 0.07, rise: 0.05, lean: 0.03 }, sandal: { tempo: 4.2, rock: 0.07, rise: 0.05, lean: 0.05 },
}
/** Far, middle or near row, in the order of the sheet. The tall ones go behind, as seen from the window, and nobody follows somebody of their own row closely. */
const ROW = [2, 1, 0, 2, 0, 1, 2, 0, 2, 1, 2, 2, 0, 2, 1, 2, 0, 2, 0, 1, 2, 0, 1, 2, 1, 2]
const LOOSE = 1.15 // more room between them than in the old strip
const COUNT = walkers.length, MOST = COUNT * 3, LAYERS = 4, THICK = 0.011, BENDS = 8, TURN = (55 * Math.PI) / 180, NEAREST = Math.PI / 2 - TURN, LATE = (10 * Math.PI) / 180
const DRUM = walkers.findIndex((w) => w.name === 'cart'), LAMPS = walkers.reduce((n, w) => n + w.lights.length, 0) * 3, FEET = walkers.reduce((n, w) => n + w.feet.length + 1, 0) * 3
const ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2))

/** The night parade: every walker a small painted card that turns towards you, in three loose rows on a path over the ground, with their own torchlight. */
export async function makeParade() {
  const map = await decoded('/art/parade-walkers.webp'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const warm = uniform(1), object = new THREE.Group(); object.name = 'parade'
  const quads = (n: number, names: string[]) => { const g = new THREE.InstancedBufferGeometry(), data = names.map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a }); g.instanceCount = 0; return { g, data } }
  const put = (a: THREE.InstancedBufferAttribute, i: number, x: number, y: number, z: number, w: number) => { const d = a.array as Float32Array; i *= 4; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = w }
  const vec = (name: string) => attribute(name, 'vec4') as any, pos = attribute('position', 'vec3') as any

  // ---- the cards: slightly bent, with a few dark sheets close behind them that give them an edge
  const cards = quads(MOST, ['foot', 'way', 'box', 'cut', 'pace', 'lamp'])
  { const p: number[] = [], idx: number[] = []
    for (let l = LAYERS; l >= 0; l--) for (let i = 0; i <= BENDS; i++) { const k = p.length / 3; p.push(i / BENDS, 0, l, i / BENDS, 1, l); if (i < BENDS) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
    cards.g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cards.g.setIndex(idx) }
  const foot = vec('foot'), way = vec('way'), box = vec('box'), cut_ = vec('cut'), move = vec('pace'), lamp = vec('lamp')
  // way: right hand side of the card as you see it (x, z), mirrored -1..1, fade. box: left, bottom, width, height in metres. move: rock, rise, slope of the road, lean. lamp: where the light comes from (right, up), how strong, seed
  const px = box.x.add(pos.x.mul(box.z)), py = box.y.add(pos.y.mul(box.w)), side = px.add(py.mul(move.w)).mul(way.z), bend = pos.x.sub(0.5).mul(2)
  const out = side.sub(py.mul(move.x)), up = py.add(side.mul(move.x)).add(pos.y.mul(move.y)).add(side.mul(move.z)), deep = bend.mul(bend).mul(box.z).mul(-0.07).sub(pos.z.mul(THICK))
  const body = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, forceSinglePass: true })
  body.positionNode = foot.xyz.add(vec3(way.x, 0, way.y).mul(out)).add(vec3(way.y.negate(), 0, way.x).mul(deep)).add(vec3(0, up, 0))
  const at = varying(vec2(cut_.x.add(pos.x.mul(cut_.z)), cut_.y.add(pos.y.mul(cut_.w)))) as any, across = varying(bend) as any, sheetNo = varying(pos.z) as any, see = varying(vec2(way.w, way.z)) as any, lit = varying(lamp) as any
  const paint = texture(map, at) as any, hot = smoothstep(0.35, 0.9, paint.r.sub(paint.b)) // flames and lanterns keep their full colour
  const toLight = vec2(lit.x.mul(see.y.sign()), lit.y).mul(vec2(1 / sheet[0], 1 / sheet[1])), soft = (d: number) => (texture(map, at.add(toLight.mul(d))) as any).level(3).a
  const bright = soft(15).oneMinus().mul(lit.z), dim = soft(-24).oneMinus().mul(lit.z.mul(0.5).add(0.5)), turned = across.mul(lit.x).mul(see.y.sign()).mul(lit.z) // the edge that looks at the nearest torch, the edge that looks away, and the bend of the card
  const flick = mx_noise_float(vec3(lit.w.mul(9), time.mul(3.2), 0)).mul(0.2).add(1)
  const old: any = paint.rgb.mul(vec3(1.12, 0.98, 0.86)).mul(hot.mul(0.75).add(1))
  const modelled = old.mul(mix(vec3(1), vec3(0.6, 0.6, 0.76), dim.mul(0.75) as any)).mul(turned.mul(0.16).add(1)).add(paint.rgb.add(0.012).mul(vec3(1.7, 0.72, 0.22)).mul(bright.mul(flick).mul(0.85)))
  const edge = paint.rgb.mul(0.16).add(vec3(0.014, 0.01, 0.02)).add(vec3(0.16, 0.06, 0.018).mul(lit.z).mul(flick).mul(0.5))
  body.maskNode = paint.a.greaterThan(0.35)
  body.colorNode = vec4(mix(modelled, edge, sheetNo.greaterThan(0.5).select(float(1), float(0))).mul(warm), smoothstep(0.35, 0.75, paint.a).mul(see.x))

  // ---- on the road: a pool of light under everybody who carries one, and a shadow under every foot
  const spots = quads(LAMPS + FEET, ['spot', 'axis', 'tilt']); { const q = new THREE.PlaneGeometry(2, 2); spots.g.setAttribute('position', q.attributes.position!); spots.g.setIndex(q.index) }
  // spot: place, strength (under zero: shadow). axis: long side (x, z), half length, half width. tilt: fall of the ground (x, z), seed, how far above the road
  const spot = vec('spot'), axis = vec('axis'), tilt = vec('tilt'), dx = axis.x.mul(pos.x).mul(axis.z).sub(axis.y.mul(pos.y).mul(axis.w)), dz = axis.y.mul(pos.x).mul(axis.z).add(axis.x.mul(pos.y).mul(axis.w))
  const road = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
  road.positionNode = spot.xyz.add(vec3(dx, dx.mul(tilt.x).add(dz.mul(tilt.y)).add(tilt.w), dz))
  const on = varying(pos.xy) as any, power = varying(spot.w) as any, seed = varying(tilt.z) as any, far = smoothstep(1, 0, on.length().add(mx_noise_float(vec3(on.mul(2.3), seed)).mul(0.12)))
  const dark = smoothstep(1, 0.2, on.length()).mul(power.negate()) // solid in the middle, most of which the card itself hides
  const dance = mx_noise_float(vec3(seed.mul(9), time.mul(3.2), 0)).mul(0.2).add(1)
  road.colorNode = power.greaterThan(0).select(vec4((vec3(1, 0.45, 0.13) as any).mul(far.mul(far)).mul(power).mul(dance), 0), vec4((vec3(0.02, 0.012, 0.035) as any).mul(dark), dark))

  // ---- the light in the air round every flame
  const halos = quads(LAMPS, ['spot', 'axis']); { const q = new THREE.PlaneGeometry(2, 2); halos.g.setAttribute('position', q.attributes.position!); halos.g.setIndex(q.index) }
  const air = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending })
  air.positionNode = spot.xyz.add(vec3(axis.x.mul(pos.x), pos.y, axis.y.mul(pos.x)).mul(axis.z))
  const ring = varying(pos.xy) as any, fall = smoothstep(1, 0, ring.length()), beam = varying(vec2(spot.w, axis.w)) as any
  air.colorNode = vec4(vec3(1, 0.47, 0.14).mul(fall.pow(5).mul(0.5).add(fall.mul(fall).mul(0.13))).mul(beam.x).mul(mx_noise_float(vec3(beam.y.mul(9), time.mul(3.2), 0)).mul(0.25).add(1)), 1)

  const people = new THREE.Mesh(cards.g, body), ground = new THREE.Mesh(spots.g, road), halo = new THREE.Mesh(halos.g, air); people.name = 'parade walkers'; ground.name = 'parade light and shadow'; halo.name = 'parade glow'
  // people are sorted by distance far below zero (cast/index.ts, 1e12 a metre); on both roads the parade passes behind all of them
  const BEHIND = -8e13; ground.renderOrder = BEHIND; people.renderOrder = BEHIND + 1; halo.renderOrder = BEHIND + 2; for (const m of [people, ground, halo]) m.frustumCulled = false
  object.add(ground, people, halo)

  let speed = 1, left = 0, going = false, place: Road = 'shop', head = 0, cut = 1e6, shown = 0, long = 20, lap = 25, size = 0, clock = 0, seen = false
  let line = new Float32Array(0) // x, y, z of the path and its direction, every STEP metres
  const STEP = 0.1, eye = new THREE.Vector3(), here = new THREE.Vector3(), beat = new THREE.Vector3()
  const lag = walkers.map(() => 0), turnedTo = new Float32Array(MOST), hand = new Int8Array(MOST) // which side of the walker you are on; 0: nobody has looked yet
  // whoever looks: the camera that hangs in the scene, not the ones behind the wet road and in the mirrors
  people.onBeforeRender = ((_r: unknown, _s: unknown, cam: THREE.Camera) => { if (cam.parent) { eyeIn(place, cam, eye); seen = true } }) as typeof people.onBeforeRender

  /** A point `s` metres along the path and `off` to its right. Sets here, tx, tz. */
  let tx = 1, tz = 0
  function onRoad(s: number, off: number) {
    const n = line.length / 5 - 1, f = Math.max(0, Math.min(n - 1e-4, s / STEP)), i = Math.floor(f), k = f - i, a = i * 5, b = a + 5, v = (o: number) => line[a + o]! + (line[b + o]! - line[a + o]!) * k
    tx = v(3); tz = v(4); const l = Math.hypot(tx, tz) || 1, more = s - f * STEP; tx /= l; tz /= l; here.set(v(0) - tz * off + tx * more, v(1), v(2) + tx * off + tz * more); here.y = heightAt(s, off, here.y); return here
  }
  function heightAt(s: number, off: number, path: number) {
    const g = place === 'hill' && s < (steps.along - 1) * steps.step ? steps : grounds[place], x = Math.max(0, Math.min(g.along - 1.001, s / g.step)), y = Math.max(0, Math.min(g.across - 1.001, (off - g.from) / g.gap)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, h = (a: number, b: number) => g.mm[a * g.across + b]! / 1000
    return path + (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v
  }
  const offOf = (i: number, s: number) => { const { rows, room: [a, b, more], rock: [c, d, middle, near] } = routes[place], r = ROW[i]!; return rows[r]! - (r ? 0 : more! * ramp(a! - 1.5, a!, s) * ramp(b! + 1.5, b!, s)) + [0, middle!, near!][r]! * ramp(c! - 1.5, c!, s) * ramp(d! + 1.5, d!, s) + (place === 'hill' ? 0.06 : 0.13) * Math.sin(i * 2.4) }
  /** Nobody keeps exactly the same pace. */
  const surge = (i: number) => 0.09 * Math.sin(clock * (0.5 + 0.07 * (i % 5)) + i * 1.9)

  type On = { i: number; slot: number; x: number; y: number; z: number; rx: number; rz: number; mirror: number; fade: number; gx: number; gz: number; hx: number; hz: number; slope: number; far: number }
  const all: On[] = Array.from({ length: MOST }, () => ({ i: 0, slot: 0, x: 0, y: 0, z: 0, rx: 1, rz: 0, mirror: 1, fade: 0, gx: 0, gz: 0, hx: 0, hz: 0, slope: 0, far: 0 })), row: On[] = []
  const lights = Array.from({ length: LAMPS }, () => ({ x: 0, y: 0, z: 0, r: 0, w: 0, foot: 0, gx: 0, gz: 0, rx: 1, rz: 0, seed: 0 }))
  function draw(dt: number) {
    row.length = 0
    for (let i = 0; i < COUNT; i++) for (let n = Math.max(0, Math.ceil((head - lag[i]! - long) / lap)); ; n++) {
      const behind = lag[i]! + n * lap, s0 = head - behind; if (s0 <= 0) break; if (behind > cut) break
      const s = s0 + surge(i), fade = ramp(0.6, 3, s) * ramp(long, long - 1.6, s) * shown, slot = i + COUNT * (n % 3); if (fade < 0.01) { hand[slot] = 0; continue }
      const o = all[row.length]!, off = offOf(i, s); onRoad(s, off); o.i = i; o.slot = slot; o.x = here.x; o.y = here.y; o.z = here.z; o.fade = fade
      const X = here.x, Y = here.y, Z = here.z, ax = tx, az = tz, d = 0.35, yf = onRoad(s + d, off).y - onRoad(s - d, off).y, ys = onRoad(s, off + d).y - onRoad(s, off - d).y, sf = Math.max(-0.5, Math.min(0.5, yf / 2 / d)), ss = Math.max(-0.5, Math.min(0.5, ys / 2 / d))
      o.gx = ax * sf - az * ss; o.gz = az * sf + ax * ss
      { // a pool of light is metres wide: it lies on the slope of the hill, not on that of one stone
        const hf = Math.max(-0.5, Math.min(0.5, (onRoad(s + 1, off).y - onRoad(s - 1, off).y) / 2)), hs = Math.max(-0.12, Math.min(0.12, (onRoad(s, off + 0.6).y - onRoad(s, off - 0.6).y) / 1.2)); o.hx = ax * hf - az * hs; o.hz = az * hf + ax * hs }
      // which way the card looks: phi is the angle between its face and the way it walks; 90 degrees is a pure side view from the right
      const ex = seen ? eye.x - X : -az, ez = seen ? eye.z - Z : ax, th = Math.atan2(-ex * az + ez * ax, ex * ax + ez * az); let h = hand[slot]!; const fresh = !h
      if (fresh) h = th >= 0 ? 1 : -1
      let a = wrap(th * h); if (a < 0) { if (a < -LATE && a > LATE - Math.PI) { h = -h; a = -a } else a = a > -Math.PI / 2 ? 0 : Math.PI }
      const want = h * Math.max(NEAREST, Math.min(Math.PI - NEAREST, a)); hand[slot] = h
      const phi = (turnedTo[slot] = fresh ? want : wrap(turnedTo[slot]! + wrap(want - turnedTo[slot]!) * (1 - Math.exp(-dt * 9))))
      const nx = ax * Math.cos(phi) - az * Math.sin(phi), nz = az * Math.cos(phi) + ax * Math.sin(phi)
      o.rx = nz; o.rz = -nx; o.mirror = Math.max(-1, Math.min(1, Math.sin(phi) / 0.34))
      // it stands on the ground under its own first and last foot
      const feet = walkers[i]!.feet, ea = (feet[0]?.[0] ?? 0) * size * o.mirror, eb = (feet[feet.length - 1]?.[0] ?? 0) * size * o.mirror, under = (e: number) => onRoad(s + e * (o.rx * ax + o.rz * az), off + e * (o.rz * ax - o.rx * az)).y, ya = under(ea)
      o.slope = Math.abs(eb - ea) > 0.1 ? Math.max(-0.7, Math.min(0.7, (under(eb) - ya) / (eb - ea))) : o.gx * o.rx + o.gz * o.rz; o.y = ya - o.slope * ea
      o.far = (eye.x - X) ** 2 + (eye.y - Y) ** 2 + (eye.z - Z) ** 2; row.push(o); if (row.length >= MOST) break
    }
    row.sort((a, b) => b.far - a.far)
    // everybody who carries a light
    let n = 0, q = 0
    for (const o of row) for (const [u, v, r] of walkers[o.i]!.lights) { const l = lights[n++]!, e = u * size * o.mirror; l.x = o.x + o.rx * e; l.z = o.z + o.rz * e; l.y = o.y + v * size; l.foot = o.y + o.hx * o.rx * e + o.hz * o.rz * e; l.r = r * size; l.w = o.fade * Math.min(1.15, 0.45 + r / 130); l.gx = o.hx; l.gz = o.hz; l.rx = o.rx; l.rz = o.rz; l.seed = o.i + u * 0.01 }
    const [spotA, axisA, tiltA] = spots.data as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute], [hs, ha] = halos.data as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute], [c0, c1, c2, c3, c4, c5] = cards.data as THREE.InstancedBufferAttribute[]
    for (let i = 0; i < n; i++) {
      const l = lights[i]!, wide = 0.75 + (l.y - l.foot) * 0.55 + l.r * 0.7
      put(spotA, q, l.x, l.foot, l.z, l.w * 0.5); put(axisA, q, 1, 0, wide, wide); put(tiltA, q++, l.gx, l.gz, l.seed, 0.045)
      put(hs, i, l.x - l.rz * 0.05, l.y, l.z + l.rx * 0.05, l.w); put(ha, i, l.rx, l.rz, l.r * 2.1, l.seed)
    }
    row.forEach((o, k) => {
      const w = walkers[o.i]!, g = gaits[w.name]!, t = clock * Math.PI * g.tempo * (1 + 0.05 * Math.sin(o.i * 3.7)) + o.i * 2.1, mid = o.y + w.top * size * 0.55
      let lx = 0, ly = 0, much = 0
      for (let j = 0; j < n; j++) { const l = lights[j]!, x = l.x - o.x, y = l.y - mid, z = l.z - o.z, d = Math.sqrt(x * x + y * y + z * z), p = l.w / (1 + (d / (size * 170)) ** 2); lx += ((x * o.rx + z * o.rz) / (d + 0.1)) * p; ly += (y / (d + 0.1)) * p; much += p }
      const l = Math.hypot(lx, ly) || 1
      put(c0!, k, o.x, o.y, o.z, 0); put(c1!, k, o.rx, o.rz, o.mirror, o.fade); put(c2!, k, w.left * size, (w.top - w.h - (w.feet.length ? Math.max(0, w.top - w.h + 2) : 0)) * size, w.w * size, w.h * size)
      put(c3!, k, w.at[0] / sheet[0], 1 - (w.at[1] + w.h) / sheet[1], w.w / sheet[0], w.h / sheet[1])
      put(c4!, k, Math.sin(t) * g.rock * (0.8 + 0.2 * Math.sin(clock * 0.7 + o.i)), Math.abs(Math.sin(t)) * g.rise * w.h * size, o.slope, g.lean); put(c5!, k, lx / l, ly / l, Math.min(1, much * 0.75), o.i)
      // shadows: a wide soft one under the body, a small dark one under every foot
      const first = w.feet[0] ?? [w.left + w.w * 0.4, w.w * 0.3], last = w.feet[w.feet.length - 1] ?? first, from = first[0] - first[1], to = last[0] + last[1], shade = (m: number, a: number, b: number, dark: number, high: number) => { const e = m * size * o.mirror, x = o.rx * e - o.rz * b * 0.35, z = o.rz * e + o.rx * b * 0.35; put(spotA, q, o.x + x, o.y + o.slope * e + (o.gz * o.rx - o.gx * o.rz) * b * 0.35, o.z + z, -dark * o.fade); put(axisA, q, o.rx, o.rz, a, b); put(tiltA, q++, o.gx, o.gz, o.i, high) }
      shade((from + to) / 2, ((to - from) / 2) * size * 1.25 + 0.1, 0.2 + (to - from) * size * 0.24, 0.72, 0.05)
      for (const [m, h] of w.feet) shade(m, h * size * 1.2 + 0.03, h * size * 0.6 + 0.075, 0.9, 0.055)
    })
    cards.g.instanceCount = row.length; spots.g.instanceCount = q; halos.g.instanceCount = n; for (const a of [...cards.data, ...spots.data, ...halos.data]) a.needsUpdate = true
  }
  return {
    object, get going() { return going }, get where() { return place },
    /** Where the big drum on its cart is now, in the coordinates of `where`, or null. One drum at a time: on a long road only every second round carries it. */
    drum(): THREE.Vector3 | null {
      if (!going || left <= 0) return null
      const every = lap * Math.ceil((long + 2.5) / lap), front = head - lag[DRUM]!, s = front < 0 ? front : ((front + 1.25) % every) - 1.25; if (head - s > cut) return null // it belonged to the part that no longer comes
      const t = s + surge(DRUM); return beat.copy(onRoad(t, offOf(DRUM, t)))
    },
    /** Starts walking. It keeps coming round for `seconds`, then the last walker leaves and it is gone. */
    start(where: Road, seconds: number) {
      const r = routes[where], curve = curveOf(where), p = new THREE.Vector3(); long = curve.getLength(); place = where; curve.arcLengthDivisions = 800; curve.updateArcLengths()
      const n = Math.ceil(long / STEP); line = new Float32Array((n + 1) * 5); for (let i = 0; i <= n; i++) { const u = Math.min(1, (i * STEP) / long); curve.getPointAt(u, p); line.set(p.toArray(), i * 5); curve.getTangentAt(u, p); line.set([p.x, p.z], i * 5 + 3) }
      size = r.wide / 4096; lap = r.wide * 1.05 * LOOSE; walkers.forEach((w, i) => { lag[i] = (4096 - w.x) * size * LOOSE }); hand.fill(0); seen = false
      speed = r.speed; head = where === 'hill' ? 12 : 9 /* the first of them are already up when you look */; clock = 0; cut = 1e6; shown = 0; left = seconds; going = true; draw(0)
    },
    /** Lets the walkers already on the road be the last ones. */
    last() { if (cut > 1e5) cut = head },
    stop() { left = 0 },
    hide() { going = false; object.removeFromParent() },
    update(dt: number) {
      if (!going) return
      head += dt * speed; clock += dt; left -= dt; shown = Math.max(0, Math.min(1, shown + (left > 0 ? dt / 1.5 : -dt / 2.5)))
      if (left <= 0 && shown <= 0) { going = false; object.removeFromParent() } else draw(dt)
    },
  }
}
