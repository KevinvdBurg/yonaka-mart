import * as THREE from 'three/webgpu'
import { builders, shelves, wareSpots, wareProp, towerRoom } from '../../../../src/game/places'
import { gameSky } from '../../../../src/game/sky'
import { loadProps, prop, propSize } from '../../../../src/game/props'
import { items } from '../../../../src/game/story/items'
const q = new URLSearchParams(location.search), r = new THREE.WebGPURenderer({ antialias: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NoToneMapping; await r.init(); document.body.append(r.domElement)
const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .05, 900), sky = gameSky(); s.add(sky.object); await loadProps()
const b = await builders[q.get('place') as 'shop'](); s.add(b.root); sky.set(q.get('sky') ?? 'night', true)
if (b.id === 'shop' && q.has('goods')) { const n: any = {}; for (const [id, it] of Object.entries(items)) { const f = it.from; if (!f || !shelves[f]) continue; const i = n[f] = (n[f] ?? -1) + 1, g = prop(it.model ?? id), h = propSize(it.model ?? id); g.scale.setScalar(Math.min(1, (f === 'stand' ? .75 : .3) / Math.max(h.x, h.y, h.z))); g.position.set(...shelves[f]!(i)); g.rotation.y = f === 'chilled' ? -Math.PI / 2 : f === 'fridge' ? Math.PI / 2 : f === 'rack' ? Math.PI : i % 8 < 4 ? Math.PI : 0; s.add(g) } for (const k in wareSpots) s.add(wareProp(k)) }
if (q.has('notrain') && b.train) b.train.visible = false
if (q.has('spots')) for (const [set, col] of [[b.spots, '#f0f'], [b.stands, '#0ff']] as const) for (const k in set) { const m = new THREE.Mesh(new THREE.SphereGeometry(.05), new THREE.MeshBasicNodeMaterial({ color: col, depthTest: false })); m.renderOrder = 99; m.position.set(...set[k]!); s.add(m) }
if (q.has('rooms')) for (const k of ['garden','lost','tea','workshop','weaving','post','lookout']) s.add(towerRoom(k)) // rooms=
;(window as any).pose = async (x: number, y: number, z: number, yaw: number, pitch = 0) => { c.position.set(x, y, z); c.rotation.set(pitch, yaw * Math.PI / 180, 0, 'YXZ'); sky.object.position.copy(c.position); for (let i = 0; i < 4; i++) { b.update(.016, 1); await r.renderAsync(s, c); await new Promise(requestAnimationFrame) } }
;(window as any).ready = true
;(window as any).drop = (pts: number[][]) => pts.map(([x, z]) => { const hits = new THREE.Raycaster(new THREE.Vector3(x, 12, z), new THREE.Vector3(0, -1, 0)).intersectObject(b.root, true).filter((h) => (h.object as any).isMesh); return [x, z, ...hits.slice(0, 6).map((h) => h.object.name.slice(0, 12) + ' ' + h.point.y.toFixed(2))].join(' | ') })
