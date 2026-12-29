// node tools/game/seat-check.mjs [--who student,granny] [--pictures DIR]
// Every guest sits on every seat of the shop. Counted: painted points of them more than 2 cm inside the bench, or inside the
// kotatsu where one stands before it. A point is painted when the drawing has paint there, so empty corners of a net do not count.
import { readdirSync } from 'node:fs'
import { game, stand, go, shot } from '../../tools/play/lib.mjs'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }
const ids = arg('who', '') ? arg('who').split(',') : readdirSync('public/art/cast').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).concat('tanuki')
const pictures = arg('pictures', '')
const SEATS = { seat: [3.0, 0, 2.95], bench: [2.25, 0, 2.95] }
/** x0, y0, z0, x1, y1, z1 in shop metres: the window seat up to the top of its cushion, its front at the face of the board under it. */
const BENCH = [1.93, 0, 2.915, 4.07, 0.515, 3.55]
const g = await game({ width: 987, height: 973 }), p = await g.page({ night: 2 })
await go(p, 'shop', [3.6, 1.9])
// the kotatsu's own box, where places.ts stands it
const TABLE = await p.evaluate(async () => { const { loadProps, prop } = await import('/src/game/props.ts'), { wareSpots } = await import('/src/game/places.ts'), T = await import('/@id/three/webgpu').catch(() => null); await loadProps?.(); const [at, turn] = wareSpots.kotatsu, o = prop('buy_kotatsu'); o.position.set(...at); o.rotation.y = turn; o.updateMatrixWorld(true); let box; o.traverse((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); box = box ? box.union(b) : b }); return [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z] })
console.log('kotatsu box', TABLE.map((v) => v.toFixed(2)).join(' '))
let worst = 0, total = 0, sampled = 0, onTable = 0
for (const [seat, at] of Object.entries(SEATS)) for (const id of ids) {
  const r = await p.evaluate(async ([id, at, BENCH, TABLE]) => {
    const { loadActor } = await import('/src/game/cast/index.ts'), { frames } = await import('/src/engine/frame.ts'), G = window.__game
    const a = window.__sitter = await loadActor(id), o = a.object
    o.userData.seats = [at]; o.userData.ground = () => 0; o.userData.solid = true; o.userData.eyesOpen = true; o.userData.reducedMotion = true
    frames.shop.group.add(o); o.position.set(...at); a.appear(0)
    void a.act?.('sit'); for (let i = 0; i < 90; i++) a.update(1 / 30, 1 + i / 30, G.camera.position)
    o.updateMatrixWorld(true)
    const data = await (await fetch((id === 'tanuki' ? '/art/' : '/art/cast/') + id + '.json')).json()
    const alpha = await Promise.all(data.atlases.map(async (q) => { const im = new Image(); im.src = (id === 'tanuki' ? '/art/' : '/art/cast/') + q.file; await im.decode(); const c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data } }))
    let count = 0, inside = 0, table = 0; const per = {}, v = o.position.clone(), M = o.matrixWorld.clone()
    o.traverse((m) => {
      if (!m.isMesh || !m.visible || !data.layers[m.name] || !m.geometry.index) return
      const cells = data.layers[m.name], pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv, ix = m.geometry.index, end = Math.min(ix.count, m.geometry.drawRange.count)
      if (m.geometry.userData.twin) return
      if (per[m.name] !== undefined) return; per[m.name] = 0 // the second draw of the same net is the same paint
      M.copy(frames.shop.inv).multiply(m.matrixWorld)
      for (let t = 0; t < end; t += 3) for (const [wa, wb] of [[1 / 3, 1 / 3], [0.8, 0.1], [0.1, 0.8], [0.1, 0.1], [0.5, 0.5], [0.5, 0], [0, 0.5]]) {
        const w = [wa, wb, 1 - wa - wb], n = [0, 1, 2].map((k) => ix.getX(t + k))
        let U = 0, V = 0, x = 0, y = 0, z = 0
        n.forEach((i, k) => { U += uv.getX(i) * w[k]; V += uv.getY(i) * w[k]; x += pos.getX(i) * w[k]; y += pos.getY(i) * w[k]; z += pos.getZ(i) * w[k] })
        const sheet = alpha[cells[0].a], px = Math.min(sheet.w - 1, Math.max(0, Math.floor(U * sheet.w))), py = Math.min(sheet.h - 1, Math.max(0, Math.floor((1 - V) * sheet.h)))
        if (sheet.d[(py * sheet.w + px) * 4 + 3] < 128) continue
        v.set(x, y, z).applyMatrix4(M); count++
        const e = 0.02
        if (v.x > BENCH[0] + e && v.x < BENCH[3] - e && v.y < BENCH[4] - e && v.z > BENCH[2] + e && v.z < BENCH[5] - e) { inside++; per[m.name]++ }
        if (v.x > TABLE[0] + e && v.x < TABLE[3] - e && v.y < TABLE[4] - e && v.y > TABLE[1] + e && v.z > TABLE[2] + e && v.z < TABLE[5] - e) table++
      }
    })
    return { count, inside, table, per: Object.fromEntries(Object.entries(per).filter(([, n]) => n)) }
  }, [id, at, BENCH, TABLE])
  total += r.inside; sampled += r.count; onTable += r.table; if (r.table) console.log(seat.padEnd(6), id.padEnd(12), r.table, 'in the kotatsu box'); worst = Math.max(worst, r.inside)
  if (r.inside || !r.count) console.log(seat.padEnd(6), id.padEnd(12), r.inside, 'of', r.count, JSON.stringify(r.per))
  if (pictures) { await stand(p, { x: at[0] + 0.75, z: at[2] - 1.15 }, 147, -27); for (let i = 0; i < 3; i++) await p.evaluate(() => window.__sitter.update(1 / 30, 5, window.__game.camera.position)); await p.waitForTimeout(350); await shot(p, `${process.cwd()}/${pictures}/${seat}-${id}.jpg`) }
  await p.evaluate(() => { window.__sitter.object.removeFromParent(); window.__sitter.dispose() })
}
console.log(`${ids.length} guests on ${Object.keys(SEATS).length} seats: ${total} painted points of ${sampled} more than 2 cm inside the bench (worst one ${worst}), page errors ${g.errors.length}; in the kotatsu box: ${onTable}`, g.errors.slice(0, 3))
await g.close(); process.exit(total || onTable || g.errors.length ? 1 : 0)
