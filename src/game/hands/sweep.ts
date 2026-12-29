/** Lets go of what was drawn once and has since left the scene.
 *  three.js (r187) keeps a record with its own buffers for every mesh it has drawn, until that mesh, its shape or its paint is disposed of.
 *  Goods on the shelves, guests who went home and things from the hand share their paint, so their records stayed for as long as the game was open.
 *  Only a record whose program is also used by another one goes: nothing ever has to be made again. */
export function sweep(renderer: unknown, scene: unknown) {
  const r = renderer as any, records = r._objects?._renderObjects as Set<any> | undefined; if (!records) return
  for (const record of records) {
    if (record.scene !== scene) continue
    let top = record.object; while (top.parent) top = top.parent
    if (top === scene) continue
    const built = r._nodes.get(record).nodeBuilderState, pipeline = r._pipelines.get(record).pipeline
    if (!built || !pipeline || built.usedTimes < 2 || pipeline.usedTimes < 2) continue
    // a trail on the ground has a shape of its own, laid anew each time
    if (record.object.name === 'footprints') record.geometry.dispose()
    record.dispose()
  }
}
