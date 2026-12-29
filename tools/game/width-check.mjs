// tools/game/width-check: walks round every guest and measures how wide they are seen, against their front.
import { game, stand, go } from '../play/lib.mjs'
const ids = ['baker','child','clerk','crane','crane_wet','futakuchi','granny','hitotsume','inspector','kappa','kasa','kitsune','lanternghost','noppera','nurse','office','singer','student','tanuki','taxi','teapot','urashima','yamabiko','zashiki','forgotten']
const floor = 0.5, g = await game({ width: 480, height: 300 }), p = await g.page({ night: 2, talk: false, atOnce: true })
const rows = await p.evaluate(async (ids) => {
  const { loadActor } = await import('/src/game/cast/index.ts'), G = window.__game; await G.go('shop', [0, 0, 0]); const { frames } = await import('/src/engine/frame.ts'), gr = G.world.built.get('shop').ground, out = []
  const free = (x, z) => gr.bounds.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]) && !gr.solid.some((b) => x > b[0] - 0.24 && x < b[2] + 0.24 && z > b[1] - 0.24 && z < b[3] + 0.24)
  /** Where they are, what they do there, and where else the player can be (the window seat). */
  const poses = [['seat', [3, 2.95], 'sit', [[2.25, 2.75], [3.75, 2.75]]], ['bench', [2.25, 2.95], 'sit', [[3, 2.75], [3.75, 2.75]]], ['counter', [0, -0.62], '', []], ['peek', [1.2, -0.62], 'peek', []], ['stool', [-1.9, -0.8], '', []], ['back counter', [1.62, -2.7], 'moved', []]]
  for (const id of ids) for (const [name, at, act, more] of poses) {
    const a = await loadActor(id), o = a.object; o.userData.ground = () => 0; o.userData.seats = [[3, 0, 2.95], [2.25, 0, 2.95]]; frames.shop.group.add(o); o.position.set(at[0], 0, at[1]); a.appear(0)
    const eye = o.position.clone(), v = o.position.clone(); let t = 1; const step = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) a.update(dt, (t += dt), eye) }
    // the widest they are, seen from straight before them, is their front
    const width = () => { o.updateMatrixWorld(true); const d = Math.hypot(eye.x - o.position.x, eye.z - o.position.z), rx = (eye.z - o.position.z) / d, rz = -(eye.x - o.position.x) / d; let lo = 9, hi = -9; o.traverse((m) => { if (!m.isMesh || !m.visible || !/^(body|head|front|coat|hat|back)/.test(m.name)) return; const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld); frames.shop.group.worldToLocal(v); const x = (v.x - o.position.x) * rx + (v.z - o.position.z) * rz; lo = Math.min(lo, x); hi = Math.max(hi, x) } }); return hi - lo }
    eye.set(at[0], 1.55, at[1] + (act === 'sit' ? -1.6 : name === 'back counter' ? 1.4 : -1.4)); if (act === 'moved') { o.position.set(3, 0, 2.95); eye.set(3, 1.55, 1.2); void a.act('sit'); step(60); o.position.set(at[0], 0, at[1]); eye.set(at[0] , 1.55, at[1] + 1.4) } else if (act) void a.act(act)
    step(70); const front = act === 'moved' ? null : width(), seen = []
    // round them, at arm's length and further, the way a walking player goes: 2.4 m a second
    for (const r of [0.7, 1.1, 1.8]) { const n = Math.ceil((2 * Math.PI * r) / 2.4 * 30); for (let i = 0; i <= n; i++) { const b = (i / n) * Math.PI * 2, x = at[0] + Math.sin(b) * r, z = at[1] + Math.cos(b) * r; if (!free(x, z)) continue; eye.set(x, 1.55, z); step(1); seen.push([width(), x, z]) } }
    for (const [x, z] of more) { eye.set(x, 1.15, z); step(60); seen.push([width(), x, z]) }
    seen.sort((q, w) => q[0] - w[0]); const f = front ?? Math.max(...seen.map((q) => q[0])); if (seen.length) out.push([id, name, +(seen[0][0] / f).toFixed(2), +seen[0][1].toFixed(2), +seen[0][2].toFixed(2), +f.toFixed(2)]); a.dispose()
  }
  return out }, ids)
const by = {}; for (const r of rows) (by[r[1]] ??= []).push(r)
let bad = 0; for (const [k, l] of Object.entries(by)) { l.sort((a, b) => a[2] - b[2]); const b = l.filter((r) => r[2] < floor); bad += b.length; console.log(k.padEnd(13), 'narrowest', l.slice(0, 3).map((r) => `${r[0]} ${r[2]} from ${r[3]},${r[4]}`).join('; '), '| under half their front:', b.length, 'of', l.length) }
console.log(`${rows.length} guests in poses, ${bad} narrower than half their front, page errors ${g.errors.length}`, g.errors.slice(0, 2)); await g.close(); process.exit(bad || g.errors.length ? 1 : 0)
