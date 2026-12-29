import type { Place } from '../../contracts'

type Point = [number, number, number]
type Lamp = { centre: Point; size: Point; colour: Point; train: boolean }
const amber: Point = [1, 0.53, 0.17], red: Point = [1, 0.27, 0.09], glass: Point = [0.51, 0.88, 0.79]

// Centres and apertures in the baked scenes, in metres. A negative taper is a moon shaft.
export function fixtures(place: Place) {
  const lamps: Lamp[] = []
  const rain: Point[] = []
  function light(centre: Point, size: Point, power: number, colour = amber, train = false) {
    lamps.push({ centre, size, colour: [colour[0] * power, colour[1] * power, colour[2] * power], train })
  }
  function globe(x: number, y: number, z: number, radius: number, power = 0.21, colour = amber) {
    light([x, y, z], [radius, radius, 0], power, colour)
  }
  function pendant(x: number, y: number, z: number, length: number, radius: number) {
    globe(x, y, z, radius * 0.8, 0.24)
    light([x, y - length / 2, z], [radius, length / 2, 1], 0.105)
  }
  function moon(x: number, y: number, z: number, width: number) {
    light([x, y, z], [width, 3.8, -1], 0.045, [0.22, 0.77, 1])
  }
  switch (place) {
    case 'shop':
      for (const sign of [-1, 1]) {
        globe(sign * 2.3, 2.19, 1.05, 0.92, 0.2)
        globe(sign * 3.2, 2.36, -0.55, 0.72, 0.16, red)
      }
      globe(0, 2.38, 2.2, 0.86, 0.18, red)
      for (const x of [-1.3, 1]) pendant(x, 2, -1.62, 1.13, 0.69)
      for (const z of [-0.39, 0.77, 1.9]) light([-4.04, 1.35, z], [0.95, 1.36, 0], 0.049, glass)
      globe(4.29, 0.92, 3.3, 0.63)
      break
    case 'room':
      globe(1.38, 0.29, -1.38, 0.82, 0.24)
      break
    case 'street':
      for (const x of [-3.95, 4.65]) globe(x, 2.35, 3.7, 1.04)
      for (const x of [-2, 2.7]) globe(x, 2.35, 3.7, 0.91, 0.19, red)
      for (const x of [-2.2, 0.35, 3.1]) rain.push([x, 2.6, 4.1])
      globe(-7.45, 1.45, 3.35, 1.13, 0.11, glass); globe(0.1, 2.53, 13.7, 0.8, 0.16, red); globe(6.4, 2.45, 13.6, 0.7, 0.14)
      pendant(4.9, 4.1, 4.05, 4.08, 1.76); pendant(-6.95, 4.1, 13.2, 4.08, 1.76); rain.push([4.9, 4.1, 4.05], [-6.95, 4.1, 13.2])
      break
    case 'bridge':
      for (const [x, z] of [[-1.62, 3.05], [1.55, 3.35]]) {
        globe(x, 1.015, z, 1.06, 0.32)
        rain.push([x, 1.45, z])
      }
      moon(-2.7, 2.65, 0.2, 1.18)
      moon(-1.64, 2.7, 0, 0.39)
      moon(3.35, 2.55, -3.1, 1.43)
      break
    case 'hill':
      for (const x of [-1.35, 1.35]) {
        globe(x, 1.71, -3.6, 0.91, 0.29)
        rain.push([x, 2.16, -3.6])
      }
      globe(5.25, 1.98, 0.91, 1.09, 0.3)
      globe(4.27, 1.73, 0.41, 0.99, 0.13)
      globe(4.09, 1.74, -0.53, 0.92, 0.1)
      rain.push([5.25, 2.23, 1.08])
      moon(-1.24, 4.35, -4.5, 1.34)
      moon(-0.15, 4.22, -4.77, 0.41)
      moon(3.7, 4.2, -5, 1.17)
      break
    case 'stop':
      pendant(-4.3, 2.63, 0.2, 2.64, 1.22)
      globe(-4.45, 2, 1.18, 0.89)
      rain.push([-4.3, 2.62, 0.2])
      for (const x of [-2.51, -1.59, -0.87, 0.87, 1.59, 2.51])
        light([x, 1.34, -1.16], [0.69, 0.84, 0], 0.096, amber, true)
      light([0, 1.02, -1.07], [1.15, 1.58, 0], 0.16, amber, true)
      break
  }
  return { lamps, rain }
}
