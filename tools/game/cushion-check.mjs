// How much of every guest who sits by the window is inside the red folded cushions at the end of the seat: node tools/game/cushion-check.mjs [OUTDIR TAG]
// Seen from three places, as a guest turns a little towards you. Counted: middles of their net's triangles, where the drawing has paint, more than 1 cm inside the pile as it was modelled (game_shop.py, window_seat). With OUTDIR also stills.
import { readdirSync } from 'node:fs'
import { game, go, shot } from '../play/lib.mjs'
const [out, tag] = process.argv.slice(2), ids = readdirSync('public/art/cast').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).concat('tanuki')
const g = await game({ width: 900, height: 760 }), p = await g.page({ night: 2 }); await go(p, 'shop', [3.6, 1.9])
let total = 0; const rows = []
for (const [seat, x] of [['seat', 3], ['bench', 2.25]]) for (const id of ids) {
  const r = await p.evaluate(async ([id, x]) => {
    const { loadActor } = await import('/src/game/cast/index.ts'), { frames } = await import('/src/engine/frame.ts'), a = await loadActor(id), o = a.object, V = o.position.clone(), out = []
    window.__cushioned?.object.removeFromParent(); window.__cushioned?.dispose(); window.__cushioned = a; o.userData.seats = [[x, 0, 2.95]]; o.userData.ground = () => 0; o.userData.night = 2; frames.shop.group.add(o)
    const dir = id === 'tanuki' ? '/art/' : '/art/cast/', data = await (await fetch(dir + id + '.json')).json(), A = await Promise.all(data.atlases.map(async (q) => { const im = new Image(); im.src = dir + q.file; await im.decode(); const c = new OffscreenCanvas(im.width, im.height), X = c.getContext('2d'); X.drawImage(im, 0, 0); return X.getImageData(0, 0, im.width, im.height) }))
    for (const side of [-1.2, 0, 1.2]) { // from the left, from before, from the right
      const eye = V.clone().set(x + side, 1.55, 1.5); o.position.set(x, 0, 2.95); a.appear(0); void a.act('sit'); for (let i = 0; i < 90; i++) a.update(1 / 30, 1 + i / 30, eye); o.updateMatrixWorld(true); let n = 0, deep = 0
      o.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry.attributes.paint || m.material.colorWrite === false) return; const P = m.geometry.attributes.position, ix = m.geometry.index, M = frames.shop.inv.clone().multiply(m.matrixWorld)
        for (let t = 0; t < ix.count; t += 3) { V.set(0, 0, 0); for (let k = 0; k < 3; k++) { const i = ix.getX(t + k); V.x += P.getX(i) / 3; V.y += P.getY(i) / 3; V.z += P.getZ(i) / 3 } V.applyMatrix4(M)
          const cell = data.layers[m.name]; if (!cell) continue; let U = 0, W = 0; for (let k = 0; k < 3; k++) { U += m.geometry.attributes.uv.getX(ix.getX(t + k)) / 3; W += m.geometry.attributes.uv.getY(ix.getX(t + k)) / 3 } const q = A[cell[0].a]; if (q.data[(Math.floor((1 - W) * q.height) * q.width + Math.floor(U * q.width)) * 4 + 3] < 128) continue
          const dx = V.x - 3.47, dz = V.z - 3.12, r8 = (8 * Math.PI) / 180, u = 0.23 - Math.abs(dx * Math.cos(r8) - dz * Math.sin(r8)), w = 0.16 - Math.abs(dx * Math.sin(r8) + dz * Math.cos(r8)), h = Math.min(u, w, 0.6 - V.y, V.y - 0.515); if (h > 0) { n++; deep = Math.max(deep, Math.min(u, w)) } } })
      out.push([n, Math.round(deep * 100)]) }
    return out }, [id, x])
  const n = r.reduce((q, [c]) => q + c, 0); total += n; if (n) rows.push(`${seat.padEnd(6)} ${id.padEnd(12)} from the left, before, the right: ${r.map(([c, d]) => `${c} (${d} cm)`).join(', ')}`)
  if (out && seat === 'seat' && /baker|futakuchi/.test(id)) for (const [i, side] of [[0, -1.2], [1, 0.6]]) { await p.evaluate(([x, side]) => { const G = window.__game, a = window.__cushioned; G.player.stand(x + side, 1.7, Math.atan2(side, 1.7 - 3.1), -0.45); for (let i = 0; i < 40; i++) a.update(1 / 30, 9 + i / 30, G.camera.position) }, [x, side]); await p.waitForTimeout(250); await p.evaluate(() => { for (let i = 0; i < 60; i++) window.__cushioned.update(1 / 30, 12 + i / 30, window.__game.camera.position) }); await p.waitForTimeout(150); await shot(p, `${out}/cushion-${id}-${i}-${tag}.jpg`) }
}
console.log(rows.join('\n')); console.log(`${total} points of ${ids.length} guests on 2 seats inside the red cushions, page errors ${g.errors.length}`, g.errors.slice(0, 2)); await g.close(); process.exit(total || g.errors.length ? 1 : 0)
