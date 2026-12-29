import * as THREE from 'three/webgpu'
import type { Settings } from './contracts'

export type Box = [number, number, number, number] // x0, z0, x1, z1
/** A floor to walk on. Several can lie over each other: the shop has a landing above it. */
export type Floor = { bounds: Box[]; solid: Box[]; height?: (x: number, z: number) => number; /** How much lower (or higher) the ground is drawn than `height` says, where only others walk. */ lies?: (x: number, z: number) => number; /** A steep and narrow way, from one end to the other: here the head follows the feet. */ flight?: THREE.Vector3[] }
export type Ground = Floor & { spawn: [number, number, number]; look?: { yaw: [number, number] }; /** The ways out of this place, in its own coordinates. */ more?: Floor[] }
/** Something in the way for now: a door that is shut. `y` is the height of its foot. */
export type Gate = { id: string; box: Box; y: number; /** The way it bars. The other way it can always be passed. */ out: [number, number] }
const R = 0.24, STEP = 0.62
const inside = (b: Box, x: number, z: number, m = 0) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m

/** Walking and looking. Knows nothing about the story. */
export class Player {
  pos = new THREE.Vector3(); yaw = 0; pitch = 0; walked = 0; seat: THREE.Vector3 | null = null
  ground: Ground = { bounds: [[-1, -1, 1, 1]], solid: [], spawn: [0, 0, 0] }
  /** Height of the floor underfoot. */ level = 0
  gates: Gate[] = []
  /** The gate the player is walking into, and for how long. */ pushing: { id: string; time: number } | null = null
  private vel = new THREE.Vector2(); private y = 0; private look: { yaw: number; pitch: number; left: number } | null = null
  onStep: () => void = () => {}
  constructor(public camera: THREE.PerspectiveCamera) {}
  enter(g: Ground, at: [number, number, number] = g.spawn) { this.ground = g; this.pos.set(at[0], 0, at[1]); this.yaw = at[2]; this.pitch = 0; this.vel.set(0, 0); this.head.set(0, 0); this.seat = null; this.path = null; this.along = null; this.level = this.y = g.height?.(at[0], at[1]) ?? 0; this.look = null; this.led = 0 }
  /** The same spot, the same step, told in the coordinates of the next place. Nothing moves. */
  cross(g: Ground, map: (v: THREE.Vector3) => THREE.Vector3, turn: number) {
    const v = new THREE.Vector3(), at = map(v.set(this.pos.x, 0, this.pos.z)), lift = at.y, c = Math.cos(turn), s = Math.sin(turn)
    this.pos.set(at.x, 0, at.z); this.y += lift; this.level += lift; this.yaw += turn; if (this.look) this.look.yaw += turn
    this.vel.set(this.vel.x * c + this.vel.y * s, this.vel.y * c - this.vel.x * s); this.seat = null
    if (this.path) { map(v.set(this.path.x, 0, this.path.z)); this.path.x = v.x; this.path.z = v.z }
    for (const p of this.along?.points ?? []) map(p)
    this.camera.position.copy(map(v.copy(this.camera.position))); this.camera.rotation.y = this.yaw; this.camera.updateMatrixWorld()
    this.ground = g
  }
  /** Put the player at an exact spot, looking an exact way. */
  stand(x: number, z: number, yaw: number, pitch: number) { this.path = null; this.along = null; this.wish++; this.pos.set(x, 0, z); this.yaw = yaw; this.pitch = pitch; this.vel.set(0, 0); this.look = null; this.led = 0; this.slid = 1; this.level = this.y = this.ground.height?.(x, z) ?? 0 }
  /** To another spot in one smooth move, without a cut. Only for a few steps inside one room. */
  glide(x: number, z: number, yaw: number, pitch: number) {
    const c = this.camera.position, cx = c.x, cz = c.z, from = this.yaw, tilt = this.pitch
    this.stand(x, z, yaw, pitch); this.seat = this.sat = null; this.slip.set(cx - x, 0, cz - z); this.slid = 0; this.yaw = from; this.pitch = tilt
    const by = yaw - from; this.look = { yaw: from + Math.atan2(Math.sin(by), Math.cos(by)), pitch, left: 1 }; this.led = 0.6
  }
  /** Seconds in which the mouse does not turn the head: a hand moving the mouse on the way to a job would leave the job facing the wrong way. */ private led = 0
  turn(dx: number, dy: number, s: Settings) {
    if (this.led > 0) return
    this.look = null; this.wish++; this.own = 0
    this.yaw -= dx * 0.0021 * s.sensitivity; this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0021 * s.sensitivity * (s.invertY ? -1 : 1), -1.15, 1.0)
    const l = this.ground.look; if (l) this.yaw = THREE.MathUtils.clamp(this.yaw, l.yaw[0], l.yaw[1])
  }
  /** Seconds since the player last turned the head. */ private own = 9; private tipped = false
  /** On the stairs the walls are an arm away and the steps are under one's feet, out of the picture. Whoever only walks looks down the steps, and round the corner instead of into the wall. Any turn of the head by hand comes first. */
  private descend(dt: number, wx: number, wz: number, ox: number, oz: number, stride: number, calm: boolean) {
    this.own += dt; const f = this.ground.more?.find((f) => f.flight && f.bounds.some((b) => inside(b, this.pos.x, this.pos.z)) && Math.abs((f.height?.(this.pos.x, this.pos.z) ?? 0) - this.level) < 0.3), len = Math.hypot(wx, wz)
    if (this.own < 0.7 || this.look || this.along || this.seat || this.steady() || len < 0.1) return
    if (!f) { if (this.tipped) { this.pitch *= Math.exp(-dt * 2.2); if (Math.abs(this.pitch) < 0.02) this.tipped = false } return }
    const p = f.flight!; let best = Infinity, i = 0
    for (let k = 0; k + 1 < p.length; k++) { const a = p[k]!, b = p[k + 1]!, ux = b.x - a.x, uz = b.z - a.z, u = Math.max(0, Math.min(1, ((this.pos.x - a.x) * ux + (this.pos.z - a.z) * uz) / (ux * ux + uz * uz || 1))), d = Math.hypot(a.x + ux * u - this.pos.x, a.z + uz * u - this.pos.z) + Math.abs(a.y + (b.y - a.y) * u - this.level) * 0.3; if (d < best - 0.02) { best = d; i = k } }
    const a = p[i]!, b = p[i + 1]!, flat = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / flat, dz = (b.z - a.z) / flat, along = (wx * dx + wz * dz) / len, went = Math.hypot(ox, oz), facing = (-Math.sin(this.yaw) * wx - Math.cos(this.yaw) * wz) / len > 0.7
    // the feet slide along a wall by themselves; the head turns the way they go. Not for whoever walks backwards or sideways
    if (facing && went > stride * 0.2 && (ox * wx + oz * wz) / went / len < 0.985) this.toward(ox, oz, dt)
    // against a wall at the end of a stretch: the way goes on round the corner
    else if (facing && went < stride * 0.2 && stride > 1e-4) {
      const ends: [THREE.Vector3, THREE.Vector3 | undefined][] = [[a, p[i - 1]], [b, p[i + 2]], [a, b], [b, a]], ahead = ends.filter(([, n]) => n).map(([c, n]) => ({ c, n: n!, d: Math.hypot(c.x - this.pos.x, c.z - this.pos.z), k: ((n!.x - c.x) * wx + (n!.z - c.z) * wz) / (Math.hypot(n!.x - c.x, n!.z - c.z) || 1) / len })).filter((e) => e.d < 0.55 && e.k > -0.5).sort((u, v) => u.d - v.d)[0]
      if (ahead) this.toward(ahead.n.x - ahead.c.x, ahead.n.z - ahead.c.z, dt)
    }
    if (calm) return
    const fall = ((b.y - a.y) / flat) * Math.sign(along), tilt = Math.abs(along) < 0.5 ? this.pitch : fall < -0.2 ? -0.68 : fall > 0.2 ? 0.14 : this.tipped ? -0.06 : this.pitch
    if (tilt !== this.pitch) { this.tipped = true; this.pitch += (tilt - this.pitch) * (1 - Math.exp(-dt * 3)) }
  }
  private toward(x: number, z: number, dt: number) { const to = Math.atan2(-x, -z) - this.yaw; this.yaw += Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-dt * 4)) }
  /** Head speed from the turn and look keys, in radians a second. */ private head = new THREE.Vector2()
  /** The turn and look keys: the head picks up speed and slows as the feet do, so a tap is a small step. */
  /** How long a turning key has been down: a tap moves the head a little, only holding on turns you round. */
  private held = 0
  private steer(dt: number, turn: number, look: number, pace: number) {
    this.held = turn || look ? this.held + dt : 0
    const k = 1 - Math.exp(-dt * 11), v = pace * (0.35 + 0.65 * THREE.MathUtils.smoothstep(this.held, 0.05, 0.45)); turn *= v; look *= v
    this.head.x += (turn * 1.9 - this.head.x) * k; this.head.y += (look * 1.25 - this.head.y) * k
    if (this.led > 0 || this.head.lengthSq() < 1e-6) return
    if (turn || look) { this.look = null; this.wish++; this.own = 0 }
    this.yaw += this.head.x * dt; this.pitch = THREE.MathUtils.clamp(this.pitch + this.head.y * dt, -1.15, 1.0)
    const l = this.ground.look; if (l) this.yaw = THREE.MathUtils.clamp(this.yaw, l.yaw[0], l.yaw[1])
  }
  /** True while the hands are at work: nobody turns or pushes the player then. */ steady: () => boolean = () => false
  /** Stop turning toward something, except on the way to a job. */ settle() { this.wish++; if (this.led <= 0) this.look = null }
  /** Turn gently toward something, unless the player looks around. */
  glance(p: THREE.Vector3, seconds = 0.8) { if (this.steady()) return; this.wish++; if (this.asks) void this.asks(p, seconds, this.wish); else this.face(p, seconds) }
  /** Looks first whether the way there is free (free-sight.ts). */ asks: ((p: THREE.Vector3, seconds: number, wish: number) => Promise<void>) | null = null
  /** Counts what the head was last asked to do, so that a late answer does not turn it. */ wish = 0
  face(p: THREE.Vector3, seconds: number) { if (this.steady()) return; const d = p.clone().sub(this.seat ?? this.camera.position); let yaw = Math.atan2(-d.x, -d.z); while (yaw - this.yaw > Math.PI) yaw -= Math.PI * 2; while (yaw - this.yaw < -Math.PI) yaw += Math.PI * 2; this.look = { yaw, pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), left: seconds } }
  /** Has the head stopped turning to something? */ get settled() { return !this.look && this.slid >= 1 }
  get standing() { return !this.seat && !this.path && !this.along && this.slid >= 1 && this.led <= 0 && this.vel.lengthSq() < 0.01 }
  /** Room for somebody to stand here? */
  fits(x: number, z: number) { return this.ground.bounds.some((b) => inside(b, x, z)) && !this.ground.solid.some((b) => inside(b, x, z, R)) }
  /** Walk a few steps by itself, straight there, unless the player takes over. */
  stroll(x: number, z: number) { this.path = { x, z, left: 2 } }
  private path: { x: number; z: number; left: number } | null = null
  /** Walk along these points by itself, looking where it goes, until the player takes over. For whoever plays with keys only. */
  follow(points: THREE.Vector3[], end: () => void = () => {}) { let far = 0; points.forEach((p, i) => { const q = i ? points[i - 1]! : this.pos; far += Math.hypot(p.x - q.x, p.z - q.z) }); this.hurry = Math.min(4, Math.max(2.3, far / 6.5)); this.path = null; this.look = null; this.along = { points, end, stuck: 0 } }
  get following() { return !!this.along }
  stopFollowing() { const a = this.along; this.along = null; a?.end() }
  private hurry = 2.9; private along: { points: THREE.Vector3[]; end: () => void; stuck: number } | null = null
  /** The floor under this point that can be reached with one step, or null. */
  private floor(x: number, z: number) {
    let best: number | null = null
    for (const g of this.gates) if (Math.abs(g.y - this.level) < 1.4 && inside(g.box, x, z, R) && (x - this.pos.x) * g.out[0] + (z - this.pos.z) * g.out[1] > 1e-7) { this.touched = g.id; return null }
    for (const f of [this.ground, ...(this.ground.more ?? [])]) {
      if (!f.bounds.some((b) => inside(b, x, z)) || f.solid.some((b) => inside(b, x, z, R))) continue
      const h = f.height?.(x, z) ?? 0; if (Math.abs(h - this.level) < STEP && (best === null || Math.abs(h - this.level) < Math.abs(best - this.level))) best = h
    }
    return best
  }
  private touched = ''
  /** Caught on a corner: with free floor ahead a little to one side, the feet go that way round it. Says how far. */
  private round(ux: number, uz: number, far: number) {
    for (const s of [0.05, 0.1, 0.16, 0.22, 0.28, 0.34, 0.42, 0.5]) for (const k of [1, -1]) {
      const px = -uz * k, pz = ux * k, x = this.pos.x, z = this.pos.z, d = Math.min(s, far)
      if (!this.free(x + px * s, z + pz * s) || !this.free(x + px * s + ux * 0.12, z + pz * s + uz * 0.12)) continue
      const h = this.floor(x + px * d, z + pz * d); if (h === null) continue
      this.pos.x += px * d; this.pos.z += pz * d; this.level = h; this.touched = ''; return d
    }
    this.touched = ''; return 0
  }
  private sat: THREE.Vector3 | null = null; private slip = new THREE.Vector3(); private slid = 1
  private free(x: number, z: number) { return this.floor(x, z) !== null }
  /** Step out of the way of someone who is walking past: mostly to the side, a little back. */
  makeWay(at: THREE.Vector3, dx: number, dz: number, dt: number) {
    if (this.steady()) return
    const rx = this.pos.x - at.x, rz = this.pos.z - at.z, d = Math.hypot(rx, rz), room = 1.25, len = Math.hypot(dx, dz)
    if (this.seat || d > room || len < 1e-5 || Math.abs(at.y - this.level) > 1) return
    const ux = dx / len, uz = dz / len; if (rx * ux + rz * uz < -0.25) return // already past
    const side = rx * -uz + rz * ux >= 0 ? 1 : -1, v = (0.6 + 2.6 * (1 - d / room)) * dt
    for (const s of [side, -side]) { const px = -uz * s + ux * 0.35, pz = ux * s + uz * 0.35, x = this.pos.x + px * v, z = this.pos.z + pz * v; if (this.free(x, z)) { this.pos.x = x; this.pos.z = z; return } }
    const x = this.pos.x + ux * v, z = this.pos.z + uz * v; if (this.free(x, z)) { this.pos.x = x; this.pos.z = z }
  }
  update(dt: number, t: number, move: { x: number; z: number; /** 1 turns left, -1 right. */ turn?: number; /** 1 looks up, -1 down. */ look?: number }, s: Settings) {
    if (this.led > 0) this.led -= dt
    this.steer(dt, move.turn ?? 0, move.look ?? 0, s.keyTurn)
    if (this.look) { const k = 1 - Math.exp(-dt * 5); this.yaw += (this.look.yaw - this.yaw) * k; this.pitch += (this.look.pitch - this.pitch) * k; if ((this.look.left -= dt) <= 0) this.look = null }
    if (move.x || move.z || this.seat) { this.path = null; if (this.along) this.stopFollowing() }
    let pace = 2.1
    if (this.along) {
      const a = this.along; while (a.points.length && Math.hypot(a.points[0]!.x - this.pos.x, a.points[0]!.z - this.pos.z) < (a.points.length > 1 ? 0.45 : 0.15)) a.points.shift()
      const p = a.points[0]
      if (!p || a.stuck > 1.2) this.stopFollowing()
      else { let to = Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)) - this.yaw; to = Math.atan2(Math.sin(to), Math.cos(to)); this.yaw += to * (1 - Math.exp(-dt * 6)); const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z), tilt = d > 0.7 ? Math.atan2(p.y - this.level, d) * 0.55 : this.pitch; this.pitch += (tilt - this.pitch) * (1 - Math.exp(-dt * 3)); move = { x: -Math.sin(to), z: -Math.cos(to) }; pace = this.hurry }
    }
    if (this.path) { const dx = this.path.x - this.pos.x, dz = this.path.z - this.pos.z, d = Math.hypot(dx, dz), v = Math.min(d, 1.5 * dt), x = this.pos.x + (dx / (d || 1)) * v, z = this.pos.z + (dz / (d || 1)) * v; if (d < 0.02 || (this.path.left -= dt) < 0 || !this.free(x, z)) this.path = null; else { this.pos.x = x; this.pos.z = z } }
    const len = Math.hypot(move.x, move.z) || 1, speed = pace, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), mx = move.x / Math.max(1, len), mz = move.z / Math.max(1, len)
    const wx = (mx * cos + mz * sin) * speed, wz = (-mx * sin + mz * cos) * speed, k = 1 - Math.exp(-dt * 11)
    this.vel.x += (wx - this.vel.x) * k; this.vel.y += (wz - this.vel.y) * k
    const was = this.walked
    if (!this.seat) {
      const ox = this.pos.x, oz = this.pos.z; this.touched = ''
      // short strides, so a slow frame cannot jump over a stair
      const n = Math.max(1, Math.ceil((this.vel.length() * dt) / 0.12))
      for (let i = 0; i < n; i++) {
        const x = this.pos.x + (this.vel.x * dt) / n, z = this.pos.z + (this.vel.y * dt) / n
        let h = this.floor(x, this.pos.z); if (h !== null) { this.pos.x = x; this.level = h }
        h = this.floor(this.pos.x, z); if (h !== null) { this.pos.z = z; this.level = h }
      }
      let went = Math.hypot(this.pos.x - ox, this.pos.z - oz)
      const stride = this.vel.length() * dt; if ((move.x || move.z) && !this.touched && stride > 1e-4 && went < stride * 0.35) went += this.round(wx / speed, wz / speed, stride * 0.8)
      this.walked += went; if (move.x || move.z) this.descend(dt, wx, wz, this.pos.x - ox, this.pos.z - oz, stride, s.reducedMotion)
      if (this.along) this.along.stuck = went < 0.3 * dt ? this.along.stuck + dt : 0
      this.pushing = this.touched && (move.x || move.z) ? { id: this.touched, time: (this.pushing?.id === this.touched ? this.pushing.time : 0) + dt } : null
      if (Math.floor(was / 0.72) !== Math.floor(this.walked / 0.72)) this.onStep()
    }
    this.y += (this.level - this.y) * (1 - Math.exp(-dt * 12))
    const calm = s.reducedMotion ? 0 : 1, going = Math.min(1, this.vel.length() / 2.1)
    const p = this.seat ?? this.pos
    const eye = this.camera.position, ox = eye.x, oy = eye.y, oz = eye.z
    eye.set(p.x, this.y + (this.seat ? this.seat.y : 1.55) + (Math.sin(this.walked / 0.72 * Math.PI * 2) * 0.018 * going + Math.sin(t * 0.9) * 0.004) * calm, p.z)
    // sitting down and getting up take a moment, they are no cut
    if (this.seat !== this.sat) { this.sat = this.seat; this.slip.set(ox, oy, oz).sub(eye); this.slid = 0; if (this.slip.length() > 2.5) this.slip.set(0, 0, 0) }
    const u = this.slid = Math.min(1, this.slid + dt / 0.65); eye.addScaledVector(this.slip, 1 - u * u * (3 - 2 * u))
    this.camera.rotation.set(this.pitch, this.yaw, Math.sin(this.walked / 0.72 * Math.PI) * 0.0025 * going * calm, 'YXZ')
  }
}
