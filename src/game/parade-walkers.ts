// Written by tools/game/parade.mjs. Do not edit by hand.
/** One walker on the sheet, in pixels. x: place in the old strip. at, w, h: box on the sheet from its top left. left, top: that corner from the point on the road between the feet, up is positive. feet: [middle, half width]. lights: [x, up, radius]. */
export type Walker = { name: string; x: number; at: [number, number]; w: number; h: number; left: number; top: number; feet: [number, number][]; lights: [number, number, number][] }
export const sheet = [2048, 1536] as const
export const walkers: Walker[] = [
  { name: 'sandal', x: 65, at: [161,1306], w: 119, h: 119, left: -55, top: 113, feet: [[1,23]], lights: [] },
  { name: 'imp', x: 170, at: [1592,638], w: 161, h: 246, left: -70, top: 240, feet: [[-27.5,16.5], [26.5,17.5]], lights: [[73,200.3,56.3]] },
  { name: 'ogre', x: 350, at: [28,638], w: 271, h: 370, left: -129, top: 362, feet: [[-51.5,33.5], [42.5,34.5]], lights: [[120,291,86.3]] },
  { name: 'kettle', x: 515, at: [1766,1036], w: 131, h: 159, left: -43, top: 153, feet: [[1,32]], lights: [] },
  { name: 'neck', x: 615, at: [1012,28], w: 249, h: 401, left: -79, top: 394, feet: [[-61,7], [11.5,47.5]], lights: [[146,145,57.6]] },
  { name: 'moss', x: 820, at: [583,638], w: 301, h: 284, left: -138, top: 277, feet: [[-45.5,40.5], [50.5,41.5]], lights: [[145.3,165.6,64.1]] },
  { name: 'umbrella', x: 995, at: [317,1036], w: 190, h: 240, left: -93, top: 240, feet: [[-15.5,4.5], [11.5,3.5]], lights: [] },
  { name: 'tengu', x: 1135, at: [28,28], w: 270, h: 582, left: -148, top: 586, feet: [[-42.5,7.5], [40,7]], lights: [[92,371.6,60]] },
  { name: 'sandal', x: 1270, at: [308,1306], w: 98, h: 96, left: -46, top: 91, feet: [[0,19]], lights: [] },
  { name: 'cart', x: 1420, at: [1701,28], w: 271, h: 395, left: -105, top: 388, feet: [[-42.5,32.5], [60.5,31.5]], lights: [[-83,343,63.8], [113,65,48]] },
  { name: 'frog', x: 1590, at: [779,1036], w: 211, h: 210, left: -76, top: 206, feet: [[-44.5,16.5], [48,16]], lights: [] },
  { name: 'cat', x: 1750, at: [28,1036], w: 261, h: 242, left: -132, top: 237, feet: [[-15,21]], lights: [] },
  { name: 'giant', x: 1920, at: [326,28], w: 336, h: 573, left: -122, top: 564, feet: [[-56.5,45.5], [59,44]], lights: [[182,481.5,83.2]] },
  { name: 'broom', x: 2135, at: [1151,638], w: 138, h: 268, left: -80, top: 261, feet: [[0.5,35.5]], lights: [[-63,193.9,52.5]] },
  { name: 'palanquin', x: 2415, at: [1289,28], w: 384, h: 396, left: -186, top: 389, feet: [[-130,51], [128,51]], lights: [[-98,256,51.2], [98,258,51.2]] },
  { name: 'lanternwalk', x: 2670, at: [1241,1036], w: 180, h: 202, left: -90, top: 196, feet: [[-29,23], [31,22]], lights: [[3,118,156.8]] },
  { name: 'wall', x: 2820, at: [690,28], w: 294, h: 437, left: -155, top: 431, feet: [[-44,26], [42.5,25.5]], lights: [[123,266.6,60]] },
  { name: 'kettle', x: 2985, at: [28,1306], w: 105, h: 127, left: -37, top: 123, feet: [[-1.5,25.5]], lights: [] },
  { name: 'drift', x: 3085, at: [327,638], w: 228, h: 347, left: -101, top: 359, feet: [], lights: [[107.1,183.7,50.4]] },
  { name: 'badger', x: 3255, at: [1317,638], w: 247, h: 266, left: -139, top: 260, feet: [[-34,22], [33.5,20.5]], lights: [] },
  { name: 'snail', x: 3430, at: [1018,1036], w: 195, h: 203, left: -95, top: 196, feet: [[-8.5,86.5]], lights: [[-19,144.4,47.5]] },
  { name: 'screen', x: 3590, at: [912,638], w: 211, h: 274, left: -77, top: 267, feet: [[-34.5,16.5], [30.5,16.5]], lights: [[114,125,44.8]] },
  { name: 'fish', x: 3745, at: [535,1036], w: 216, h: 236, left: -103, top: 231, feet: [[0,38]], lights: [[-85.5,152,48.6], [93.1,186.2,48.6]] },
  { name: 'imp', x: 3860, at: [1449,1036], w: 126, h: 189, left: -55, top: 185, feet: [[-21.5,12.5], [20.5,14.5]], lights: [[56.9,156.2,43.9]] },
  { name: 'umbrella', x: 3965, at: [1603,1036], w: 135, h: 172, left: -66, top: 172, feet: [[-4.5,15.5]], lights: [] },
  { name: 'lanternwalk', x: 4040, at: [434,1306], w: 81, h: 92, left: -41, top: 88, feet: [[-0.5,22.5]], lights: [[1.3,53.1,70.6]] },
]
