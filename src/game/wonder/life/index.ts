// The air is alive: dust, fireflies, moths, leaves, snow, and after two o'clock the lights.
import * as THREE from 'three/webgpu'
import { float, hash, instanceIndex, positionGeometry, smoothstep, uniform, uv, varying, vec3 } from 'three/tsl'
import { amount, type MakePart } from '../types'
import { across, worldToStreet } from '../../../engine/frame'
import type { Place } from '../../contracts'
import { weatherAt, type Built } from '../../places'
import type { State } from '../../story/engine'
import { bitMaterial, bitSpec, wingGeometry, wingMaterial, wingSpec } from './flutter'
import { glowMaterial, lightSpec, parade, type Light } from './glow'
import { breathOf, castOf, embersOf, snowfall, type Sky, type Time } from './homes'
import { cloud, seen, snowLine, u } from './shared'

type Set = { key: string; place: Place; group: THREE.Group; fade: number }

const timeOf = (s?: State): Time => (s?.phase === 'two' || s?.phase === 'break' ? 'two' : s?.phase === 'dawn' ? 'dawn' : 'eve')
const skyOf = (place: Place, s?: State): Sky => {
  const w = s ? weatherAt(place, s) : 'clear'
  return w === 'snow' ? 'snow' : w === 'wind' ? 'wind' : w === 'rain' || w === 'drizzle' ? 'light' : w === 'showers' || w === 'storm' ? 'heavy' : 'dry'
}

/** The little warmth that leaves the hands when something is given. The same for every gift. */
function givenSparks() {
  const origin = uniform(new THREE.Vector3()), age = uniform(9)
  const h = (k: number) => hash(instanceIndex.mul(7).add(k))
  const t = age.sub(h(1).mul(0.14)).max(0)
  const dir = vec3(h(2).sub(0.5).mul(2), h(3).mul(0.9).sub(0.15), h(4).sub(0.5).mul(1.2)).normalize()
  const out = float(1).sub(t.mul(-3.6).exp()).mul(h(5).mul(0.16).add(0.07))
  const p = origin.add(dir.mul(out)).add(vec3(t.mul(7).add(h(6).mul(6.28)).sin().mul(0.012), t.mul(t).mul(0.07).add(t.mul(0.05)), 0))
  const size = h(7).mul(0.009).add(0.008)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor
  m.positionNode = p.add(u.right.mul(positionGeometry.x.mul(size).mul(2))).add(u.up.mul(positionGeometry.y.mul(size).mul(2)))
  const life = h(8).mul(0.5).add(0.75)
  const a = varying(smoothstep(0, 0.06, t).mul(smoothstep(life, life.mul(0.35), t)))
  const r = uv().mul(2).sub(1).length()
  const core = smoothstep(0.34, 0.2, r), halo = smoothstep(1, 0.1, r).pow(2).mul(0.3)
  m.colorNode = vec3(1.5, 0.95, 0.36).mul(core).add(vec3(1, 0.45, 0.12).mul(halo)).mul(a)
  m.opacityNode = core.mul(a).mul(0.8)
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1)
  g.setIndex(q.getIndex()); for (const [n, at] of Object.entries(q.attributes)) g.setAttribute(n, at)
  g.instanceCount = 26
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false; mesh.name = 'life-sparks'
  return { mesh, origin, age }
}

export const makeLife: MakePart = async ({ camera: eyeCamera, settings, layer }) => {
  const object = new THREE.Group(); object.name = 'life'
  const quad = new THREE.PlaneGeometry(1, 1), wings = wingGeometry()
  const glow = glowMaterial(), lies = glowMaterial(-0.35), wing = wingMaterial(), bit = bitMaterial() // -0.35: the bridge's water
  const sets = new Map<string, Set>()
  const sparks = givenSparks(); layer('street').add(sparks.mesh)
  const fall = cloud(quad, bit, snowfall().map((x, i) => bitSpec(x, (i * 0.618034 + 0.291) % 1)), 6); fall.name = 'life-snow'; fall.userData.fade = 0; fall.visible = false; layer('street').add(fall)
  const loaded = new Map<Place, { built: Built; current: Set }>()
  seen.lights = (id) => { const l = (loaded.get(id as Place)?.built ?? place)!.lights; return { warm: l.warm.value, cool: l.cool.value } }
  let place: Built | undefined, jumped = true
  let give: boolean | THREE.Vector3 = false
  let embers: THREE.Mesh | undefined, emberAge = 0, emberLeft = 0
  const emberCache = new Map<string, THREE.Mesh>()
  const prev = new THREE.Vector3(), eye = new THREE.Vector3(), forward = new THREE.Vector3()

  const build = (b: Built, time: Time, sky: Sky) => {
    const key = `${b.id}|${time}|${sky}`
    let set = sets.get(key)
    if (set) return set
    const c = castOf(b.id, time, sky), group = new THREE.Group(); group.name = 'life ' + key
    const add = (mesh: THREE.Mesh, name: string) => { mesh.name = 'life-' + name; group.add(mesh) }
    const lightSpecs = (l: Light[]) => l.map((x, i) => lightSpec(x, (i * 0.618034 + 0.137) % 1))
    if (c.water.length) add(cloud(quad, lies, lightSpecs(c.lights.filter((l) => c.water.includes(l))), 5), 'reflections')
    if (c.bits.length) add(cloud(quad, bit, c.bits.map((x, i) => bitSpec(x, (i * 0.618034 + 0.291) % 1)), 6), 'bits')
    if (c.wings.length) add(cloud(wings, wing, c.wings.map((x, i) => wingSpec(x, (i * 0.618034 + 0.419) % 1)), 7), 'wings')
    if (c.lights.length) {
      const specs = lightSpecs(c.lights)
      // a reflection must keep its own light's seed, or the two drift apart
      const twins = group.getObjectByName('life-reflections') as THREE.Mesh | undefined
      if (twins) { group.remove(twins); add(cloud(quad, lies, specs.filter((_, i) => c.water.includes(c.lights[i]!)), 5), 'reflections'); twins.geometry.dispose() }
      add(cloud(quad, glow, specs, 7), 'lights')
    }
    set = { key, place: b.id, group, fade: 0 }
    sets.set(key, set); layer(b.id).add(group)
    return set
  }

  const showEmbers = (key: 'hill' | 'shop' | 'breath', seconds: number) => {
    let mesh = emberCache.get(key)
    if (!mesh) {
      mesh = cloud(quad, glow, (key === 'breath' ? breathOf() : embersOf(key)).map((x, i) => lightSpec(x, (i * 0.618034 + 0.53) % 1)), 7)
      mesh.name = 'life-embers'; emberCache.set(key, mesh); layer(key === 'hill' ? 'hill' : 'shop').add(mesh)
    }
    if (embers) embers.visible = false
    embers = mesh; embers.visible = true; emberLeft = seconds; emberAge = 0; parade.on.value = 0
  }

  return {
    object,
    add(b, state) { loaded.set(b.id, { built: b, current: build(b, timeOf(state), skyOf(b.id, state)) }) },
    enter(b, state, walked) {
      if (walked && place) { across(place.id, b.id, seen.wake); across(place.id, b.id, prev); place = b; return }
      place = b
      for (const [id, l] of loaded) { l.current = build(l.built, timeOf(state), skyOf(id, state)); for (const s of sets.values()) if (s.place === id) s.fade = s === l.current ? 1 : 0 }
      fall.userData.fade = skyOf('hill', state) === 'snow' ? 1 : 0
      if (embers) embers.visible = false
      embers = undefined; emberLeft = 0; parade.on.value = 0; sparks.age.value = 9; sparks.mesh.visible = false; jumped = true
    },
    event(name) {
      if (name === 'give') give = true
      else if (name.startsWith('give:')) {
        const xyz = name.slice(5).split(',').map(Number)
        if (xyz.length === 3 && xyz.every(Number.isFinite)) give = new THREE.Vector3().fromArray(xyz)
      }
      else if (name === 'fx:parade' && (place?.id === 'hill' || place?.id === 'shop')) showEmbers(place.id, 48)
      else if (name === 'fx:stool' && place?.id === 'shop') showEmbers('breath', 6)
      else if (name === 'fx:clear') emberLeft = Math.min(emberLeft, 3)
    },
    update(dt, _t, camera, state) {
      if (!place) return
      const still = settings.reducedMotion, step = dt * (still ? 0.22 : 1)
      u.clock.value += step
      camera.updateMatrixWorld()
      eye.setFromMatrixPosition(camera.matrixWorld)
      seen.eye.copy(eye)
      seen.right.setFromMatrixColumn(camera.matrixWorld, 0)
      seen.up.setFromMatrixColumn(camera.matrixWorld, 1)

      // the wake: one lagging point and one smoothed speed, whatever the number of things
      if (jumped || eye.distanceTo(prev) > 1.5) { seen.wake.copy(eye); u.stir.value = 0; jumped = false }
      else if (dt > 0) {
        const speed = still ? 0 : Math.min(1, eye.distanceTo(prev) / dt / 2.4)
        u.stir.value += (speed - u.stir.value) * (1 - Math.exp(-dt * (speed > u.stir.value ? 7 : 1.1)))
        seen.wake.lerp(eye, 1 - Math.exp(-dt * 1.8))
      }
      prev.copy(eye)

      const time = timeOf(state), share = amount(settings), white = skyOf('hill', state) === 'snow'
      for (const [id, l] of loaded) { const sky = skyOf(id, state); if (l.current.key !== `${id}|${time}|${sky}`) l.current = build(l.built, time, sky) }
      fall.userData.fade = Math.max(0, Math.min(1, fall.userData.fade + (white ? dt : -dt) / 2.5)); fall.visible = fall.userData.fade > 0
      ;(fall.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(fall.userData.full * share)
      if (white) snowLine.value = skyOf('street', state) === 'snow' ? -99 : 4
      for (const s of sets.values()) {
        const current = loaded.get(s.place)?.current
        s.fade = s === current ? Math.min(1, s.fade + dt / 2.5) : Math.max(0, s.fade - dt / 2.5)
        s.group.visible = s.fade > 0 || s === current
        if (!s.group.visible) continue
        for (const m of s.group.children as THREE.Mesh[]) {
          m.userData.fade = s.fade
          ;(m.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.max(1, Math.round(m.userData.full * share))
        }
      }

      if (embers) {
        emberLeft -= dt; emberAge += dt
        parade.age.value = emberAge
        parade.on.value = Math.max(0, Math.min(1, parade.on.value + (emberLeft > 0 ? dt / 1.2 : -dt / 2.5)))
        ;(embers.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(embers.userData.full * share)
        embers.userData.fade = 1
        if (emberLeft <= 0 && parade.on.value <= 0) { embers.visible = false; embers = undefined }
      }

      if (give) {
        if (give === true) {
          eyeCamera.getWorldDirection(forward).setY(0).normalize()
          sparks.origin.value.copy(eye).addScaledVector(forward, 0.72).y -= 0.34
        } else sparks.origin.value.copy(give)
        sparks.origin.value.applyMatrix4(worldToStreet)
        give = false
        sparks.age.value = 0; sparks.mesh.visible = true
      } else if (sparks.mesh.visible) {
        sparks.age.value += dt
        if (sparks.age.value > 1.6) sparks.mesh.visible = false
      }
    },
  }
}
