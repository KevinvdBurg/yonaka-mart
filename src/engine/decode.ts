import * as THREE from 'three/webgpu'

/** A picture that is unpacked before it is handed over. An <img> is only unpacked when it goes to the graphics chip, and that holds up the frame. */
export async function decoded(url: string, o: { flipY?: boolean; premultiply?: boolean; half?: boolean } = {}) {
  const answer = await fetch(url); if (!answer.ok) throw Error('Missing picture ' + url)
  let bitmap = await createImageBitmap(await answer.blob(), { imageOrientation: o.flipY === false ? 'none' : 'flipY', premultiplyAlpha: o.premultiply ? 'premultiply' : 'none', colorSpaceConversion: 'none' })
  if (o.half) { const whole = bitmap; bitmap = await createImageBitmap(whole, { resizeWidth: whole.width >> 1, resizeHeight: whole.height >> 1, resizeQuality: 'high' }); whole.close() }
  const map = new THREE.Texture(bitmap)
  map.flipY = false; map.premultiplyAlpha = !!o.premultiply; map.needsUpdate = true // the bitmap already lies the right way up
  return map
}
