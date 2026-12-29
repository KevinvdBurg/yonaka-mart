// Cuts the scenery into pieces with coarser versions, once, so the game need not do it at every start. node tools/pack/cuts.mjs [--check]
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'; import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'; import { MeshoptEncoder } from 'meshoptimizer'
import { cutUp, mark, MOST } from '../../src/engine/cut.ts'
globalThis.self = globalThis; await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready, MeshoptEncoder.ready])
const dir = 'public/models/', check = process.argv.includes('--check'), PLACES = /^(exterior|game_(shop|room|lanes|stairs|bridge|hill|stop))\.glb$/; let old = 0, total = 0
for (const f of readdirSync(dir).filter((f) => PLACES.test(f))) {
  const file = dir + f.replace('.glb', '.cut'), b = readFileSync(dir + f), { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
  scene.updateMatrixWorld(true); const list = {}, data = []; let at = 0, had = {}
  if (check && existsSync(file)) { const z = gunzipSync(readFileSync(file)); had = JSON.parse(z.subarray(4, 4 + z.readUInt32LE(0))) }
  scene.traverse((m) => {
    const g = m.geometry; if (!m.isMesh || (g.index?.count ?? 0) / 3 <= MOST) return
    const p = g.attributes.position, raw = p.isInterleavedBufferAttribute ? p.data.array : p.array, scale = m.matrixWorld.getMaxScaleOnAxis(), sign = mark(g.index.array, raw, scale)
    if (check) { if (had[m.name]?.mark !== sign) { old++; console.error(`FAIL the stored cut of ${f} ${m.name} is ${had[m.name] ? 'older than the model' : 'missing'}`) } return }
    const xyz = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { xyz[i * 3] = p.getX(i); xyz[i * 3 + 1] = p.getY(i); xyz[i * 3 + 2] = p.getZ(i) }
    list[m.name] = { mark: sign, pieces: cutUp(g.index.array, xyz, scale, MeshoptSimplifier.simplify).map(({ ids, levels, box }) => { const e = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(ids.buffer), ids.length, 4, 'TRIANGLES'), one = { levels, box, count: ids.length, at, bytes: e.length }; data.push(e); at += e.length; return one }) }
  })
  if (check) continue
  const head = Buffer.from(JSON.stringify(list)), size = Buffer.alloc(4); size.writeUInt32LE(head.length); const z = gzipSync(Buffer.concat([size, head, ...data]), { level: 9 }); writeFileSync(file, z); total += z.length
}
if (old) { console.error('Run: npm run pack'); process.exit(1) }
console.log(check ? 'PASS stored cuts' : `cuts ${(total / 1e6).toFixed(1)} MB`)
