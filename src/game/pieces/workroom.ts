// The coworker's back room. Its paper door is always there, in the end wall of the passage at the foot of the stairs, behind the curtain: shut and dark.
// On night 9 a lamp burns behind it, with a woman's shadow at a loom. Open, the shadow is a crane. The stairs stay the stairs.
import * as THREE from 'three/webgpu'
import { color, float, mix, mx_fractal_noise_float, mx_noise_float, positionLocal, smoothstep, step, texture, uniform, vec2, vec3 } from 'three/tsl'
import { positionPlace } from '../../engine/frame'
import { propTint } from '../props'
import { WORK_DOOR } from '../places'
import { box, drawn, featherShape, glow, join, lampLight, lampMaterial, mesh, noise, soft, tube, turned, type Piece, type V3 } from './kit'

const AT = new THREE.Vector3(WORK_DOOR.x, 0, WORK_DOOR.z), HALF = 0.4645, TOP = 2.135, LEAF = -0.075, BACK = -2.05
const RED = '#c8372f'

/** Side view, she faces right. Red: loom and body. Green: near arm and beater. */
const woman = () => drawn(544, 1024, (x) => {
  x.fillStyle = '#000'; x.fillRect(0, 0, 544, 1024)
  const P = (d: string) => new Path2D(d)
  soft(x, '#f00', 9, (c) => { // loom: posts, top beam, cloth beam, warp, treadle cords, bench
    c.lineWidth = 21; c.stroke(P('M430 262 L436 1024')); c.lineWidth = 17; c.stroke(P('M318 268 L560 250')); c.lineWidth = 12; c.stroke(P('M300 742 L560 716 M300 742 L306 1024'))
    c.lineWidth = 5; c.stroke(P('M292 712 L560 640 M292 718 L560 672')); c.beginPath(); c.arc(292, 716, 23, 0, 7); c.fill()
    c.lineWidth = 3; for (let i = 0; i < 7; i++) c.stroke(P(`M${470 + i * 8} 268 L${466 + i * 8} 700`)); c.lineWidth = 10; c.stroke(P('M458 470 L540 462 M458 640 L540 632')); c.lineWidth = 20; c.stroke(P('M40 852 L250 846'))
  })
  soft(x, '#f00', 6, (c) => { // hair, face, neck, kimono, sash
    c.fill(P('M196 338 C232 340 250 366 250 392 C251 402 262 412 263 419 C263 425 254 425 254 429 C257 434 254 437 252 440 C255 446 250 450 248 453 C246 466 232 468 216 464 L214 496 L164 500 C168 470 158 452 148 432 C132 390 150 338 196 338 Z'))
    c.fill(P('M160 352 C132 330 92 344 90 380 C89 412 122 424 150 410 Z')); c.lineWidth = 7; c.stroke(P('M84 344 L150 372'))
    c.fill(P('M158 482 C190 474 226 484 240 508 C262 548 268 610 262 680 C300 720 352 752 372 800 C386 850 372 960 372 1024 L58 1024 C50 940 66 880 84 838 C70 800 82 742 92 700 C84 620 102 512 158 482 Z'))
    c.fill(P('M98 640 C60 632 46 660 50 700 C54 742 78 752 100 742 Z M56 726 C44 762 52 790 66 806 L92 742 Z'))
  })
  soft(x, '#0f0', 7, (c) => { // the arm that pulls the beater home, sleeve hanging from it
    c.fill(P('M176 520 C204 502 236 520 256 556 C284 604 316 634 366 640 L372 660 C340 674 318 672 300 664 C312 716 306 776 286 812 C256 804 232 770 226 716 C206 660 170 590 176 520 Z'))
    c.beginPath(); c.ellipse(376, 650, 17, 11, 0.2, 0, 7); c.fill(); c.lineWidth = 13; c.stroke(P('M404 276 L390 700')); c.lineWidth = 22; c.stroke(P('M386 660 L390 712'))
  })
}, true)

/** Facing left. Red: body, legs, tail and the bare wing it holds out. Green: neck and head, bent to that wing. Blue: the wing that still has its feathers. */
const crane = () => drawn(1024, 1024, (x) => {
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); const P = (d: string) => new Path2D(d)
  soft(x, '#f00', 8, (c) => {
    c.fill(P('M342 548 C380 470 520 462 640 520 C740 566 820 628 878 716 C830 704 800 712 768 704 C790 730 794 752 788 786 C744 760 706 734 660 720 C560 752 424 742 366 668 C334 630 326 588 342 548 Z'))
    c.lineWidth = 14; c.stroke(P('M508 716 C514 790 500 838 506 1024 M578 716 C596 800 582 858 600 1024')); c.lineWidth = 21; c.stroke(P('M505 852 L507 866 M584 862 L586 874'))
    c.lineWidth = 22; c.stroke(P('M420 570 C340 566 282 540 236 494')); c.lineWidth = 15; c.stroke(P('M236 494 C190 486 150 462 116 420')); c.lineWidth = 9; c.stroke(P('M116 420 L78 372')) // two thin bones and a hand
    c.lineWidth = 4; for (const [a, b, d, e] of [[300, 540, 290, 594], [268, 520, 252, 574], [214, 490, 196, 540], [180, 478, 160, 522]]) c.stroke(P(`M${a} ${b} L${d} ${e}`))
    c.fill(P('M124 428 C132 474 122 530 88 574 C78 524 86 466 106 414 Z M88 388 C84 432 62 474 26 500 C28 452 48 406 74 370 Z'))
  })
  soft(x, '#0f0', 6, (c) => {
    c.lineWidth = 60; c.stroke(P('M396 590 C352 548 344 490 366 432')); c.lineWidth = 44; c.stroke(P('M366 436 C392 372 402 318 372 268')); c.lineWidth = 35; c.stroke(P('M374 276 C348 216 286 206 256 250'))
    c.beginPath(); c.ellipse(252, 262, 41, 29, 1.0, 0, 7); c.fill(); c.fill(P('M221 262 C210 330 208 384 214 446 C232 394 252 336 276 284 Z'))
    c.fill(P('M214 420 C190 440 176 474 178 512 C202 492 218 462 222 428 Z')) // the feather it has hold of
  })
  soft(x, '#00f', 7, (c) => { // spread upward and back, open only at the fingertips
    c.fill(P('M450 580 C432 470 440 380 500 300 C560 340 640 440 680 560 C610 620 510 630 450 580 Z'))
    for (let i = 0; i < 10; i++) { const a = -1.86 + i * 0.158, l = 500 - Math.abs(i - 3) * 23, X = 520 + i * 11, Y = 505 + i * 6; c.save(); c.translate(X, Y); c.rotate(a); c.beginPath(); c.moveTo(0, -26); c.bezierCurveTo(l * 0.45, -48, l * 0.85, -46, l, 2); c.bezierCurveTo(l * 0.85, 26, l * 0.45, 40, 0, 26); c.fill(); c.restore() }
  })
}, true)

const turn = (p: any, pivot: [number, number], a: any) => { const q = p.sub(vec2(...pivot)), c = a.cos(), s = a.sin(); return vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))).add(vec2(...pivot)) }
const frame = (u: any) => step(0, u.x).mul(step(u.x, 1)).mul(step(0, u.y)).mul(step(u.y, 1))

export function workroom(): Piece {
  const object = new THREE.Group(); object.position.copy(AT)
  const open = uniform(0), beat = uniform(0), breath = uniform(0), pull = uniform(0), flame = uniform(1), alive = uniform(0)
  const lampAt: V3 = [-0.3, 0.52, -0.62], here = positionPlace.sub(vec3(AT.x, AT.y, AT.z))

  // ---- the paper door ------------------------------------------------------------------------------------
  const her = woman(), LOW = 0.4, PW = 0.88, PH = 1.66
  /** How much light the door lets through at (x, y) in the doorway. */
  const shadowed = (x: any, y: any) => {
    const u = vec2(x.div(PW).add(0.5), y.sub(LOW).div(PH)).add(vec2(flame.sub(1).mul(0.05), flame.sub(1).mul(0.03)))
    const lean = turn(u, [0.35, 0.3], beat.mul(0.03)), arm = turn(u, [0.74, 0.75], beat.mul(-0.17))
    return texture(her, lean).r.max(texture(her, arm).g.mul(frame(arm))).mul(frame(u))
  }
  const bars = (x: any, y: any) => { const line = (v: any, w: number) => smoothstep(w + 0.006, w, v.abs()); return line(x.div(0.22).add(0.5).fract().sub(0.5).mul(0.22), 0.007).max(line(y.sub(LOW).div(PH / 6).add(0.5).fract().sub(0.5).mul(PH / 6), 0.007)).max(step(PW / 2 - 0.02, x.abs())).max(step(y, LOW + 0.02)).max(step(LOW + PH, y)) }
  const sheet = new THREE.MeshBasicNodeMaterial(), slide = open.mul(0.86), px = positionLocal.x, py = positionLocal.y, rx = px.sub(slide)
  const fibre = mx_fractal_noise_float(vec3(px.mul(9), py.mul(34), 2), 3), wash = mx_fractal_noise_float(vec3(px.mul(5), py.mul(5), 8), 3), away = vec2(rx.sub(0.12).mul(1.15), py.sub(1.02)).length()
  const burn = smoothstep(1.25, 0, away).mul(flame), dark = shadowed(rx, py)
  const lit = mix(color('#6e2f1c'), color('#e98a35'), smoothstep(0.05, 0.5, burn)), bright = mix(lit, vec3(1.32, 1.0, 0.6), smoothstep(0.45, 0.98, burn)).mul(fibre.mul(0.14).add(wash.mul(0.1)).add(1))
  sheet.colorNode = mix(bright, mix(color('#2c1522'), color('#4a2320'), burn), dark.mul(0.965))
  // with nobody at work: dim paper, and the lantern in the passage on it from the right
  const idle = vec3(0.4, 0.165, 0.07).mul(float(1).div(vec2(px.sub(0.5), py.sub(1.75)).length().div(0.75).pow(2).add(1)).add(0.22)).mul(fibre.mul(0.16).add(wash.mul(0.12)).add(1)).mul(propTint)
  sheet.colorNode = mix(idle, sheet.colorNode as any, alive)
  const leaf = new THREE.Group(); leaf.position.z = LEAF; object.add(leaf)
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.02, PH + 0.02).translate(0, LOW + PH / 2, -0.006), sheet); leaf.add(pane)
  const lampWorld = AT.clone().add(new THREE.Vector3(...lampAt)), lamp = { at: lampWorld, colour: [2.9, 1.5, 0.62] as [number, number, number], reach: 0.75, level: flame.mul(alive) }
  const shopLight = lampLight([{ at: new THREE.Vector3(4.42, 1.8, -4.05), colour: [1.25, 0.72, 0.3], reach: 0.9 }], vec3(0.3, 0.19, 0.12)).mul(propTint)
  const wood: THREE.BufferGeometry[] = [box('#4a2c22', [0.94, LOW - 0.04, 0.022], [0, LOW / 2, 0]), box('#5a3524', [0.94, 0.05, 0.034], [0, LOW, 0]), box('#5a3524', [0.94, 0.06, 0.034], [0, 0.045, 0]), box('#5a3524', [0.94, 0.06, 0.034], [0, LOW + PH + 0.02, 0])]
  for (const s of [-1, 1]) wood.push(box('#5a3524', [0.045, TOP - 0.02, 0.034], [s * 0.445, TOP / 2, 0]))
  for (let i = -1; i <= 2; i++) if (i < 2) wood.push(box('#4e2e20', [0.014, PH, 0.016], [i * 0.22, LOW + PH / 2, 0.004])); for (let i = 1; i < 6; i++) wood.push(box('#4e2e20', [0.88, 0.014, 0.014], [0, LOW + (PH / 6) * i, 0.002]))
  for (let i = 0; i < 6; i++) wood.push(box('#2c1816', [0.006, LOW - 0.1, 0.004], [-0.36 + i * 0.145, LOW / 2 + 0.01, 0.012]))
  wood.push(turned('#1f1a2b', [[0, 0], [0.03, 0], [0.026, 0.004], [0, 0.002]], [0.4, 1.0, 0.018], [Math.PI / 2, 0, 0]))
  leaf.add(mesh(join(wood), lampMaterial(shopLight), 0.002))
  leaf.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicNodeMaterial | undefined; if (m) m.maskNode = positionPlace.x.greaterThan(AT.x - HALF) }) // it slides into the wall, not over the panelling of the stairs
  // the track it runs in: a frame that lines the opening, where the curtain left the posts unpainted
  const DEEP = 0.13, IN = -0.055; object.add(mesh(join([...[-1, 1].map((s) => box('#4a2c22', [0.024, TOP, DEEP], [s * (HALF - 0.002), TOP / 2, IN])), box('#4a2c22', [HALF * 2, 0.024, DEEP], [0, TOP - 0.004, IN])]), lampMaterial(shopLight), 0.002))

  // ---- its light on the shop floor and the wall beside it: the real shadow of door, loom and hand ----------
  const beam = (x: any, y: any, z: any) => { const s = z.div(z.sub(LEAF).add(1.25)), X = x.add(float(0.1).sub(x).mul(s)), Y = y.add(float(1.15).sub(y).mul(s)); const lx = X.add(slide), inLeaf = step(lx.abs(), 0.475), hole = smoothstep(z.mul(0.05).add(HALF), z.mul(-0.05).add(HALF), X.abs()).mul(step(0, Y)).mul(step(Y, TOP)); return hole.mul(mix(float(1.25), float(1).sub(bars(lx, Y)).mul(float(1).sub(shadowed(X, Y).mul(0.9))), inLeaf)) }
  const far = (d: any) => float(1).div(d.mul(1.3).pow(2).add(1)), warm = vec3(1, 0.5, 0.17), hush = mx_noise_float(positionPlace.mul(9)).mul(0.25).add(0.9)
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3).rotateX(-Math.PI / 2).translate(-0.1, 0.016, 1.56), glow(warm.mul(beam(here.x, float(0), here.z)).mul(far(here.z)).mul(smoothstep(2.9, 1.2, here.z)).mul(hush).mul(flame).mul(alive).mul(0.62))); spill.renderOrder = 3
  const side = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.3).rotateY(-Math.PI / 2).translate(0.545, 1.15, 0.6), glow(warm.mul(beam(float(0.545), here.y, here.z)).mul(far(here.z)).mul(smoothstep(1.05, 0.5, here.z)).mul(hush).mul(flame).mul(alive).mul(open.mul(-0.12).add(0.27)))); side.renderOrder = 3
  object.add(spill, side)

  // ---- the room behind -----------------------------------------------------------------------------------
  const inside = new THREE.Group(); object.add(inside)
  const light = lampLight([lamp], vec3(0.13, 0.115, 0.17)), room = lampMaterial(light)
  const shell = [box('#8f9068', [3.6, 0.04, 2.2], [0.2, -0.022, BACK / 2 - 0.08]), box('#5b3b2c', [3.6, 0.05, 2.2], [0.2, 2.38, BACK / 2 - 0.08]), box('#a88762', [0.05, 2.5, 2.2], [-1.35, 1.2, BACK / 2 - 0.1]), box('#a88762', [0.05, 2.5, 2.2], [1.75, 1.2, BACK / 2 - 0.1])]
  for (const [x, z] of [[-0.55, 0], [0.4, 0], [1.35, 0]]) shell.push(box('#2f4a44', [0.035, 0.004, 2.1], [x!, 0.0005, BACK / 2 + z!])); shell.push(box('#2f4a44', [3.4, 0.004, 0.035], [0.2, 0.0005, -1.05]))
  for (const x of [-1.28, 1.68]) shell.push(box('#4a2f27', [0.1, 2.4, 0.1], [x, 1.2, BACK + 0.06])); shell.push(box('#4a2f27', [3.2, 0.09, 0.05], [0.2, 2.27, BACK + 0.05]), box('#4a2f27', [3.2, 0.06, 0.04], [0.2, 0.03, BACK + 0.05]))
  // andon: a paper lamp on the floor
  const [ax, , az] = lampAt; for (const s of [-1, 1]) for (const k of [-1, 1]) shell.push(box('#2c1b1e', [0.016, 0.62, 0.016], [ax + s * 0.12, 0.31, az + k * 0.12])); shell.push(box('#2c1b1e', [0.27, 0.02, 0.27], [ax, 0.12, az]), box('#2c1b1e', [0.27, 0.016, 0.27], [ax, 0.61, az]))
  // the loom, knee-high, with the white cloth running off it over the mats
  const W = '#8a5a38', lx = 1.02, lz = -1.2, loom: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) { loom.push(box(W, [0.05, 0.05, 1.0], [lx + s * 0.34, 0.5, lz]), box(W, [0.055, 1.02, 0.055], [lx + s * 0.34, 0.51, lz - 0.16]), box(W, [0.05, 0.52, 0.05], [lx + s * 0.34, 0.26, lz + 0.46]), box(W, [0.05, 0.62, 0.05], [lx + s * 0.34, 0.31, lz - 0.48])) }
  loom.push(tube(W, 0.03, 0.76, [lx, 1.02, lz - 0.16], [0, 0, Math.PI / 2]), tube('#efe9dc', 0.06, 0.58, [lx, 0.55, lz + 0.46], [0, 0, Math.PI / 2]), tube('#e8dfcb', 0.05, 0.6, [lx, 0.63, lz - 0.48], [0, 0, Math.PI / 2]), box(W, [0.62, 0.04, 0.03], [lx, 0.74, lz + 0.05]), box(W, [0.62, 0.05, 0.03], [lx, 0.55, lz + 0.05]), box('#6b3f2a', [0.7, 0.05, 0.24], [lx, 0.3, lz + 0.78]), box('#6b3f2a', [0.05, 0.3, 0.2], [lx - 0.3, 0.15, lz + 0.78]), box('#6b3f2a', [0.05, 0.3, 0.2], [lx + 0.3, 0.15, lz + 0.78]))
  for (let i = 0; i < 22; i++) { const x = lx - 0.27 + i * 0.0257; loom.push(box('#f0ead8', [0.0035, 0.0035, 0.86], [x, 0.6 + (i % 2) * 0.018, lz - 0.02], [0.05, 0, 0])); if (i % 2) loom.push(box('#d9cbb0', [0.003, 0.36, 0.003], [x, 0.82, lz - 0.16])) }
  loom.push(turned('#c08a4a', [[0, -0.09], [0.018, -0.03], [0.018, 0.03], [0, 0.09]], [lx - 0.06, 0.62, lz + 0.22], [0, 0, 1.45]))
  const furniture = mesh(join([...shell, ...loom]), room); inside.add(furniture)
  const cloth = new THREE.PlaneGeometry(0.5, 1, 10, 60), q = cloth.attributes.position!, path = new THREE.CatmullRomCurve3([[lx, 0.6, lz + 0.1], [lx, 0.61, lz + 0.44], [lx - 0.02, 0.45, lz + 0.53], [lx - 0.06, 0.06, lz + 0.58], [lx - 0.2, 0.012, lz + 0.72], [lx - 0.5, 0.012, lz + 0.86], [lx - 0.78, 0.012, lz + 0.94]].map((p) => new THREE.Vector3(...(p as V3))))
  for (let i = 0; i < q.count; i++) { const u = 0.5 - q.getY(i), s = q.getX(i), c = path.getPointAt(Math.min(1, u)), t = path.getTangentAt(Math.min(1, u)), n = new THREE.Vector3(-t.z, 0, t.x), k = smooth(0.35, 0.7, u); const acrossX = (1 - k) + k * Math.abs(n.x || 0), side = s * (0.9 + 0.1 * acrossX); q.setXYZ(i, c.x + side * (1 - k) + n.x * -s * k, c.y + 0.012 * k * (1 + Math.sin(s * 26 + u * 40)) + 0.004, c.z + n.z * -s * k) }
  cloth.computeVertexNormals(); const silk = paintCloth(cloth), weave = lampMaterial(lampLight([lamp], vec3(0.3, 0.27, 0.34), vec3(-0.4, 0.75, 0.5))); weave.side = THREE.DoubleSide; inside.add(new THREE.Mesh(silk, weave))
  const paperLamp = new THREE.MeshBasicNodeMaterial(); paperLamp.colorNode = mix(vec3(1.0, 0.45, 0.14), vec3(1.7, 1.28, 0.74), smoothstep(0.3, 0.02, here.y.sub(0.36).abs())).mul(flame).mul(alive)
  inside.add(new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.48, 0.225).translate(ax, 0.365, az), paperLamp))

  // the back wall, and what stands between it and the lamp
  const bird = crane(), S = 1.98, CX = 0.56, wall = new THREE.MeshBasicNodeMaterial(), wx = here.x, wy = here.y, u = vec2(wx.sub(CX).div(S).add(0.5), wy.sub(0.1).div(S)).add(vec2(flame.sub(1).mul(0.06), flame.sub(1).mul(0.05)))
  const neck = turn(u, [0.37, 0.42], pull.mul(-0.085)), wing = turn(u, [0.5, 0.46], breath.mul(0.085)), cast = texture(bird, u).r.max(texture(bird, neck).g.mul(frame(neck))).max(texture(bird, wing).b.mul(frame(wing)).mul(0.92)).mul(frame(u))
  const plaster = mx_fractal_noise_float(vec3(wx.mul(3), wy.mul(3), 4), 4).mul(0.12).add(mx_noise_float(vec3(wx.mul(22), wy.mul(30), 1)).mul(0.05)).add(1), near = vec2(wx.sub(0.35).mul(0.8), wy.sub(0.95)).length()
  const washed = mix(vec3(1.18, 0.78, 0.38), color('#5a2c1e'), smoothstep(0.1, 1.55, near)).mul(plaster).mul(flame)
  wall.colorNode = mix(washed, color('#1d0e18').mul(plaster), cast.mul(0.985)).mul(alive)
  inside.add(new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.5).translate(0.2, 1.2, BACK + 0.02), wall))

  // ---- feathers: on the mats, in the air, and two that come out under the door -----------------------------
  const down = featherShape(0.15), white = lampMaterial(lampLight([lamp], vec3(0.3, 0.3, 0.4))); white.side = THREE.DoubleSide
  const N = 34, FALL = 7, all = new THREE.InstancedMesh(down, white, N + FALL), m = new THREE.Matrix4(), o = new THREE.Object3D(); all.frustumCulled = false; inside.add(all)
  for (let i = 0; i < N; i++) { const a = noise(i) * 6.28, r = 0.15 + 0.75 * Math.sqrt(noise(i + 60)); o.position.set(0.35 + Math.cos(a) * r * 1.25, 0.004 + noise(i + 8) * 0.012, -0.85 + Math.sin(a) * r * 0.85); o.rotation.set(noise(i + 3) * 0.5 - 0.25, noise(i + 5) * 6.28, noise(i + 4) * 0.4 - 0.2); o.scale.setScalar(0.55 + 0.75 * noise(i + 17)); o.updateMatrix(); all.setMatrixAt(i, o.matrix) }
  const slip = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); slip.colorNode = lampMaterial(lampLight([{ at: AT.clone().add(new THREE.Vector3(0.1, 0.5, 0.35)), colour: [1.5, 0.95, 0.5], reach: 0.8, level: flame.mul(alive) }], vec3(0.55, 0.56, 0.66))).colorNode
  const out = [0, 1].map((i) => { const f = mesh(down, slip, 0.0016); f.scale.setScalar(i ? 1.15 : 1.45); object.add(f); return f })

  let goal = 0, since = 0, wait = 0
  return {
    object, look: [0, 1.15, 0],
    mode(name, instant) { const lit = name !== 'workroom', was = alive.value > 0; alive.value = lit ? 1 : 0; spill.visible = side.visible = lit; goal = name === 'workroom_open' ? 1 : 0; if (lit && !was && !goal) since = 0; if (instant && lit) { open.value = goal; since = 20 } if (!lit) open.value = 0; inside.visible = goal > 0 || open.value > 0 },
    update(dt, t) {
      since += dt; if (goal && !inside.visible) inside.visible = true
      open.value += (goal - open.value) * (1 - Math.exp(-dt * 2.4)); if (Math.abs(goal - open.value) < 0.002) open.value = goal; leaf.position.x = -open.value * 0.86
      flame.value = 1 + 0.035 * Math.sin(t * 6.1 + Math.sin(t * 2.3) * 2) + 0.03 * Math.sin(t * 11.3)
      const c = (t % 2.6) / 2.6; beat.value = c < 0.12 ? smooth(0, 0.12, c) : 1 - smooth(0.3, 0.72, c) // click, and slide
      breath.value = Math.sin(t * 0.9); wait = t % 5.2; pull.value = wait < 1.1 ? -smooth(0, 1.1, wait) : wait < 1.45 ? -1 + 2.2 * smooth(1.1, 1.45, wait) : 1.2 * (1 - smooth(1.6, 3.6, wait))
      out.forEach((f, i) => { const k = smooth(0.6 + i * 2.2, 2.2 + i * 2.4, since); f.visible = k > 0 && alive.value > 0; f.position.set(i ? -0.2 : 0.13, 0.006, -0.12 + k * (i ? 0.33 : 0.52)); f.rotation.set(0.05 * Math.sin(t * 1.7 + i), (i ? 1.9 : 0.75) + 0.8 * (1 - k), 0) })
      if (inside.visible) { for (let i = 0; i < FALL; i++) { const v = (t * 0.075 + i / FALL) % 1, a = t * 1.1 + i * 2.1; o.position.set(-0.05 + 0.95 * noise(i + 70) + 0.13 * Math.sin(a), 1.75 * (1 - v) + 0.02, -0.5 - 0.8 * noise(i + 80) + 0.06 * Math.cos(a)); o.rotation.set(0.7 * Math.sin(a), i + t * 0.4, 0.7 * Math.cos(a)); o.scale.setScalar(0.8 * Math.min(1, v * 9, (1 - v) * 9)); o.updateMatrix(); m.copy(o.matrix); all.setMatrixAt(N + i, m) } all.instanceMatrix.needsUpdate = true }
    },
  }
}
const smooth = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
function paintCloth(g: THREE.BufferGeometry) {
  const u = g.attributes.uv!, c = new Float32Array(u.count * 3), t = new THREE.Color()
  for (let i = 0; i < u.count; i++) t.set(Math.abs(u.getX(i) - 0.8) < 0.04 ? RED : '#f6f1e6').multiplyScalar(0.96 + 0.05 * Math.sin(u.getY(i) * 180)).toArray(c, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g
}
