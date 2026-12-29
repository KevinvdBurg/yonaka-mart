/** Everything that can sit in the player's pockets. `from` is where it is found: a shelf in the shop, or a station. */
export type Item = { name: string; jp?: string; note?: string; from?: 'fridge' | 'chilled' | 'goodsA' | 'goodsB' | 'rack' | 'stand' | 'hot' | 'oden' | 'rice' | 'coffee' | 'micro'; keep?: true; model?: string; price?: number }
export const items: Record<string, Item> = {
  oden_daikon: { name: 'Oden with daikon', price: 160, jp: '大根', from: 'oden', model: 'oden_daikon', note: 'Soaked all day.' },
  oden_egg: { name: 'Oden with egg', price: 180, jp: '玉子', from: 'oden', model: 'oden_egg', note: 'Brown all the way in.' },
  oden_konnyaku: { name: 'Oden with konnyaku', price: 140, jp: 'こんにゃく', from: 'oden', model: 'oden_konnyaku', note: 'Wobbles. Tastes of nothing.' },
  oden_chikuwa: { name: 'Oden with chikuwa', price: 170, jp: 'ちくわ', from: 'oden', model: 'oden_chikuwa', note: 'A fish cake with a hole in it.' },
  oden_mochi: { name: 'Oden with a mochi purse', price: 220, jp: '餅巾着', from: 'oden', model: 'oden_mochi', note: 'Fried tofu with a rice cake hidden inside.' },
  oden_kombu: { name: 'Oden with knotted kombu', price: 140, jp: '昆布', from: 'oden', model: 'oden_kombu', note: 'Tied by hand. Tastes of the sea.' },
  onigiri_salmon: { name: 'Salmon onigiri', price: 200, jp: '鮭', from: 'rice', note: 'Shaped by you.' },
  onigiri_plum: { name: 'Plum onigiri', price: 180, jp: '梅', from: 'rice', note: 'Very sour.' },
  onigiri_plain: { name: 'Plain salt onigiri', price: 150, jp: '塩', from: 'rice', note: 'Rice and salt.' },
  bento: { name: 'Cold bento', price: 480, jp: '弁当', from: 'chilled', note: 'Better hot.' },
  bento_hot: { name: 'Warm bento', price: 520, jp: '弁当', from: 'micro', note: 'The lid is steamed up.' },
  pan_melon: { name: 'Melon bread', price: 190, jp: 'メロンパン', from: 'chilled', note: 'Contains no melon.' },
  pudding: { name: 'Custard pudding', price: 260, jp: 'プリン', from: 'chilled', note: 'Trembles when a train goes by.' },
  dango: { name: 'Dango', price: 220, jp: '団子', from: 'chilled', note: 'Three on a stick.' },
  cucumber: { name: 'Cucumber', price: 120, jp: 'きゅうり', from: 'chilled', note: 'Sells mostly after two.' },
  mikan: { name: 'Mikan', price: 90, jp: 'みかん', from: 'chilled', note: 'Peels in one piece, nearly.' },
  nikuman: { name: 'Steamed bun', price: 190, jp: '肉まん', from: 'hot', note: 'Too hot to hold in one hand.' },
  coffee_cup: { name: 'Hot coffee', price: 230, jp: 'コーヒー', from: 'coffee', note: 'Poured by you.' },
  tea_cup: { name: 'Cup of hot tea', price: 150, jp: 'お茶', from: 'coffee', note: 'Brewed strong.' },
  tea_bottle: { name: 'Cold barley tea', price: 170, jp: '麦茶', from: 'fridge' },
  ramune: { name: 'Ramune', price: 190, jp: 'ラムネ', from: 'fridge', note: 'There is a marble inside.' },
  milk_bottle: { name: 'Bottle of milk', price: 180, jp: '牛乳', from: 'fridge' },
  peach_drink: { name: 'Peach Water', price: 240, jp: '桃水', from: 'fridge', note: 'Glass bottle. A woman on the label.' },
  ice: { name: 'Ice', price: 210, jp: '氷', from: 'fridge', note: 'One bag.' },
  candle: { name: 'Candle', price: 140, jp: 'ろうそく', from: 'goodsB' },
  gloves: { name: 'Gloves', price: 580, jp: '手袋', from: 'goodsB' },
  blanket: { name: 'Blanket', price: 880, jp: '毛布', from: 'goodsB', note: 'Tartan, for some reason.' },
  towel: { name: 'Towel', price: 360, jp: '手ぬぐい', from: 'goodsB' },
  hat_knit: { name: 'Knitted hat', price: 680, jp: '毛糸の帽子', from: 'goodsB', note: 'Five in stock.' },
  matches: { name: 'Matches', price: 80, jp: 'マッチ', from: 'goodsB' },
  batteries: { name: 'Batteries', price: 390, jp: '電池', from: 'goodsB' },
  soap: { name: 'Soap', price: 170, jp: '石けん', from: 'goodsB' },
  comb: { name: 'Comb', price: 280, jp: 'くし', from: 'goodsA' },
  mask_paper: { name: 'Paper mask', price: 350, jp: 'お面', from: 'goodsA', note: 'A fox with red ears.' },
  bell: { name: 'Small bell', price: 240, jp: '鈴', from: 'goodsA' },
  tape: { name: 'Sticky tape', price: 190, jp: 'テープ', from: 'goodsA' },
  needle_kit: { name: 'Needle and thread', price: 320, jp: '針と糸', from: 'goodsA' },
  notebook: { name: 'Notebook', price: 240, jp: '帳面', from: 'goodsA' },
  fan_paper: { name: 'Paper fan', price: 260, jp: 'うちわ', from: 'goodsA' },
  teru_bozu: { name: 'Teru teru bozu', price: 250, jp: 'てるてる坊主', from: 'goodsA', note: 'A cloth doll. Hang it up and the rain stops, allegedly.' },
  newspaper: { name: "Yesterday's paper", price: 130, jp: '新聞', from: 'rack' },
  magazine: { name: 'Magazine', price: 380, jp: '雑誌', from: 'rack' },
  postcard: { name: 'Postcard', price: 110, jp: '絵はがき', from: 'rack', note: 'Mountains, in summer.' },
  umbrella_red: { name: 'Red umbrella', price: 720, jp: '傘', from: 'stand' },
  umbrella_blue: { name: 'Blue umbrella', price: 720, jp: '傘', from: 'stand' },
  umbrella_clear: { name: 'Clear umbrella', price: 480, jp: 'ビニール傘', from: 'stand' },
  // story things: kept until the story takes them
  scarf: { name: 'Your scarf', jp: 'マフラー', keep: true, note: 'One dropped stitch.' },
  hat_bundle: { name: 'Bundle of five hats', jp: '帽子', keep: true },
  leaf_umbrella: { name: 'Tiny leaf umbrella', keep: true, note: 'It opens and shuts.' },
  coin: { name: 'Old coin', jp: '五円', keep: true, note: 'Five yen.' },
  map_sketch: { name: "The tanuki's map", keep: true, note: 'North is wherever he was standing.' },
  locker_tag: { name: 'Locker tag 6', jp: '春', keep: true, note: 'The writing on the back is the clerk\'s.' },
  key: { name: 'Small brass key', jp: '鍵', keep: true },
  seeds: { name: 'Packet of seeds', jp: '種', keep: true, note: 'It says "thank you" and nothing else.' },
  photo: { name: 'Old photograph', jp: '写真', keep: true },
  fax: { name: 'Fax from head office', jp: 'ファクス', keep: true },
  letter: { name: 'Letter', jp: '手紙', keep: true },
  soup_flask: { name: 'Flask of soup', jp: '水筒', keep: true },
  feather: { name: 'White feather', jp: '羽', keep: true },
  cloth_crane: { name: 'Woven cloth', jp: '布', keep: true, note: 'White, with one red thread.' },
  teacup_chipped: { name: 'Chipped cup', keep: true },
  saucer_worn: { name: 'Worn saucer', keep: true },
  cloth_black: { name: 'Black cloth', jp: '布', keep: true, note: 'The end of a roll.' },
  name_plate: { name: 'Scraped name plate', jp: '名札', keep: true },
  cassette: { name: 'Cassette tape', jp: 'カセット', keep: true },
  umbrella_old: { name: 'Patched umbrella', keep: true, note: 'It blinked.' },
  brush: { name: "The clerk's brush", jp: '筆', keep: true },
  mended_clock: { name: 'Mended clock', keep: true, model: 'buy_clock' },
  cloth_woven: { name: 'Cloth from the loom', jp: '布', keep: true, model: 'towel', note: 'Your own work. One edge is straight.' },
  herb_tea: { name: 'Garden tea', keep: true, model: 'tea_cup', note: 'From the roof.' },
}
/** What the player can buy for the shop at dawn. Each one is noticed by someone later. */
export type Ware = { name: string; price: number; text: string; model: string; /** Not for the shop but for the road outside. */ street?: true }
export const wares: Record<string, Ware> = {
  radio: { name: 'Second-hand radio', price: 400, model: 'buy_radio', text: 'Gets one station. Ballads, mostly.' },
  plant: { name: 'Money tree', price: 500, model: 'buy_plant', text: 'Needs watering more than you\'d think.' },
  curtain: { name: 'Indigo curtain', price: 700, model: 'buy_curtain', text: 'For customers who would rather not be looked at.' },
  lamp: { name: 'Paper lamp', price: 700, model: 'buy_lamp', text: 'Enough light to read by.' },
  fishbowl: { name: 'Goldfish', price: 600, model: 'buy_fishbowl', text: 'One fish. Works nights.' },
  clock: { name: 'Pendulum clock', price: 800, model: 'buy_clock', text: 'Wrong by eleven minutes, always the same eleven.' },
  rug: { name: 'Long rug', price: 900, model: 'buy_rug', text: 'You can see who has walked on it.' },
  steamer: { name: 'Bun steamer', price: 1300, model: 'buy_steamer', text: 'You can smell it from the bakery.' },
  grinder: { name: 'Hand grinder', price: 1300, model: 'buy_grinder', text: 'Takes longer. Customers like to watch.' },
  kotatsu: { name: 'Kotatsu', price: 1800, model: 'buy_kotatsu', text: 'A heated table with a quilt. Hard to get people out of.' },
  jukebox: { name: 'Jukebox', price: 2300, model: 'buy_jukebox', text: 'Thirty songs. Number nineteen has a B-side.' },
  aquarium: { name: 'Big aquarium', price: 2900, model: 'buy_aquarium', text: 'Six fish and a plastic castle.' },
  cathouse: { name: 'House for the cats', price: 500, model: 'gift_cats', street: true, text: 'One room, one blanket. They\'ll pretend not to care.' },
  plum: { name: 'Plum tree in a tub', price: 800, model: 'gift_plum', street: true, text: 'It flowers in the cold.' },
  parasol: { name: 'Red bench and parasol', price: 900, model: 'gift_parasol', street: true, text: 'For anybody who\'s early, or doesn\'t want to go home yet.' },
  streetlights: { name: 'Lanterns over the road', price: 1100, model: 'gift_lanterns', street: true, text: 'Fifteen. You can see them from the window seat.' },
}
/** From this night on the paper has a second part: what is over can go to the road outside. */
export const STREET_FROM = 9
export const forStreet = (id: string) => !!wares[id]?.street
export const roomNames: Record<string, string> = { garden: 'Moss garden', lost: 'Lost and found', tea: 'Tea room', workshop: 'Workshop', weaving: 'Weaving room', post: 'Night post', lookout: 'Rooftop lookout' }
/** What each room does for the shop, in the player's words. */
export const roomPerks: Record<string, string> = {
  garden: 'There\'s a cup of garden tea on the counter every night.', lost: 'People round up for umbrellas now.', tea: 'People round up for your tea now.',
  workshop: 'People round up for small things now.', weaving: 'People round up for warm things now.', post: 'People round up for papers and cards now.', lookout: 'The light up here brings one more in.',
}
export const prepJobs: Record<string, { name: string; text: string; does: string }> = {
  broth: { name: 'Skim the broth', text: 'Ten slow strokes with the ladle.', does: 'You can see the eggs again.' },
  windows: { name: 'Wipe the windows', text: 'Inside only.', does: 'The road can see the lamp again.' },
  lanterns: { name: 'Trim the lanterns', text: 'Wicks short, paper dry.', does: 'The lantern will notice.' },
  floor: { name: 'Mop the floor', text: 'Mind the wet bit.', does: 'Now you’ll see who has been in.' },
  kettle: { name: 'Fill the big kettle', text: 'It ticks as it warms.', does: 'It’s ticking. The next cup will be a hot one.' },
}

/** What the last clerk wrote beside each job: a line for each of the fourteen nights, so none comes back. No line says what a job earns, only who will be glad of it. */
const tonight: Record<string, string[]> = {
  broth: ['Skim it until you can see the eggs. Someone will want one.', 'Wet night. People like a bowl they can see the bottom of.', 'Slow strokes. In fog they smell the shop before they see it.', 'Skim it, then the lid. Whoever walks here through snow wants it hot.', 'Round the edge first. Foam on a bowl worries people.', 'Keep the lid close by. I don’t quite trust the roof.', 'Festival feet are tired feet. They’ll be glad to stand by the pot.', 'The daikon should be soft by now. Old teeth will be glad of it.', 'Skim it all the same. If nobody comes, it’s your supper.', 'Leave an egg near the top. Someone always asks late.', 'Ten strokes. You’re eating tonight as well.', 'The last bus is a cold one. Have it clear before it gets in.', 'Take out any loose kombu. It startles people in the ladle.', 'Take your time. Someone will ask for the usual.'],
  windows: ['Inside only. From the road you can’t tell there’s a light on.', 'They’ll mist over again. Do it for whoever forgot an umbrella.', 'In fog a clean window is easier to find than a door.', 'Our side only. Whoever is out in this should see the lamp.', 'Do the corners. People with forms look at corners.', 'Do them early. In a storm people run for the nearest light.', 'People look in on their way to the dancing. Let them.', 'Start low down. That’s where the children look in.', 'Wipe them anyway. We’re open, even if it’s quiet.', 'The wind sticks leaves to them. Then the bus driver can’t see us.', 'Once over will do. You’ll want to see who’s at the door.', 'The last bus turns out there. The driver likes a light to turn by.', 'Do the one by the seat well. Someone may want to look out.', 'Right up to the top. Tonight they’ll all be looking in.'],
  lanterns: ['Short wicks, dry paper. Do the one by the door first.', 'Dry your hands first. Wet paper tears.', 'Cut them all the same. A long one smokes.', 'Not too short. They have the snow to compete with.', 'Hang them straight as well. Crooked ones get written down.', 'Check the hooks. It’s going to blow.', 'Do these before the festival ones go up. They get jealous.', 'Turn them to face the room. They like to see who comes in.', 'Trim them low. It’ll be a quiet night.', 'Keep the door shut while you do it. The wind’s up.', 'A small snip is enough tonight.', 'I cut one crooked once. It hasn’t forgotten. Be careful.', 'Do the middle one last. It’s the hardest to reach.', 'Fresh wicks for all of them. They’ll want to be seen tonight.'],
  floor: ['Once over. On a clean floor you can see who has been in.', 'Start by the umbrella stand, before someone slips.', 'Dry it well. Not everyone who comes in has shoes on.', 'Every boot brings snow in. The next one shouldn’t have to wade.', 'Under the shelves too. That’s where they’ll bend down and look.', 'Leave the mop by the door. Whoever comes in tonight will drip.', 'Do it before the wooden sandals come. They slide.', 'Mop towards the door, or you’ll end up on an island. I did.', 'Do it for the light-footed ones. You only see them by their prints.', 'It’ll be leaves tonight. They stick to bare feet.', 'Round the table legs. There’ll be a lot of feet.', 'Wring the mop out twice. Old knees don’t trust a wet floor.', 'Round the stool as well. You never know who’ll sit down.', 'Do it properly. A lot of people are coming.'],
  kettle: ['Fill it to the dent. The first cup goes to someone cold.', 'All the way up. People with exams drink it by the pot.', 'Warm the cups as well. Some only come in to hold one.', 'Let it tick. Whoever comes in out of the snow listens for it.', 'Have tea ready. People with forms never ask for it.', 'Fill it while it’s calm. Wet people want tea before anything.', 'All that singing makes people hoarse. Fill it right up.', 'The night shift drinks it scalding. Start early.', 'Fill it for two. A full kettle is better company.', 'Fill it before they ask. The ones who don’t ask want it most.', 'To the brim. They’ll all have a second cup.', 'Put the lid on straight, or it whistles at people.', 'Fill it for one more than you think.', 'Right to the top. Nobody will want to be first to go home.'],
}
export const jobTonight = (id: string, night: number) => tonight[id]![(night - 1) % 14]!

/** Prepared food has a quality for each portion. A packet off a shelf never does. */
export function shelfItem(id: string) {
  const from = items[id]?.from
  return !!from && !['oden', 'rice', 'coffee', 'micro'].includes(from)
}

export const placement: Record<string, string> = {
  radio: 'By the oden pot', plant: 'By the magazine rack', curtain: 'On the wall by the stairs',
  lamp: 'Beside the window seat', fishbowl: 'On the counter by the hot case', clock: 'Above the drinks fridge',
  rug: 'Between the shelves', steamer: 'Beside the till', grinder: 'Beside the coffee machine',
  kotatsu: 'By the front window', jukebox: 'At the stockroom end of the counter', aquarium: 'By the stairs',
  cathouse: 'By the persimmon wall', plum: 'Across the road', parasol: 'In front of the barber\'s', streetlights: 'Along the houses opposite',
}

/** The thing as somebody would say it in the middle of a sentence. */
export function spoken(id: string) {
  const name = items[id]!.name.toLowerCase()
  return /^(oden|melon bread|gloves|matches|batteries|ice$|dango|soap|sticky|cold barley|ramune|peach|hot coffee)/.test(name) ? 'some ' + name : /^yesterday/.test(name) ? name : (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name
}
