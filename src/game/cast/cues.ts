import { bystanders, saying } from './faces'
import { turnOf } from './held'
// Lines the scripts already have, and the gesture that belongs to them. A line under `act who name` in the script does not need this.
const lines: [RegExp, string, string][] = [
  [/four umbrellas by the door|umbrellas is shivering/i, 'kasa', 'shiver'],
  [/It comes as far as the counter, and looks at your hand/i, 'kasa', 'look'],
  [/The saucer's dry/i, 'kasa', 'hop'], [/said anything so nice to it/i, 'kasa', 'bow'],
  [/It goes and stands by the door/i, 'kasa', 'turn'], [/watching the far bank|pretending it can't read|watches them go/i, 'kasa', 'turn'],
  [/looks at that\. It looks at the dark/i, 'kasa', 'look2'], [/umbrella is better at it than you/i, 'kasa', 'dance'], [/umbrella is better at it than you/i, 'tanuki', 'dance'],
  [/It looks at the parade\. It looks at you/i, 'kasa', 'look2'], [/umbrella stays where it is/i, 'kasa', 'shiver'], [/thinking about it|It knows|Nobody's closing anything/i, 'kasa', 'look'],
  [/raincoat is dry/i, 'child', 'prints'], [/counts six pebbles/i, 'child', 'look'],
  [/no face at all\. He's waving/i, 'noppera', 'waveslow'], [/waving at something behind you/i, 'noppera', 'waveslow'],
  [/long, happy breath in/i, 'noppera', 'cup'], [/goes on waving/i, 'noppera', 'waveslow'],
  [/He's still waving/i, 'noppera', 'wave'], [/delighted\. You can tell by the hat/i, 'noppera', 'circle'], [/waves at the bow/i, 'noppera', 'wave'], [/said something enormous/i, 'noppera', 'hat'],
  [/He's waving at her|faceless gentleman waves|He waves to (you|everybody)/i, 'noppera', 'wave'],
  [/rice ball in her hand\. Her hair has another/i, 'futakuchi', 'rice'], [/One dinner, please|One small, sensible bento/i, 'futakuchi', 'one'], [/It's a cold night/i, 'futakuchi', 'rub'], [/with compartments/i, 'futakuchi', 'square'],
  [/behind her head|says the (hair|back of her head)|The back mouth has already/i, 'futakuchi', 'back'], [/opposite ends\. In the middle/i, 'futakuchi', 'eat'], [/hair is eating a rice ball/i, 'futakuchi', 'dumplings'],
  [/^Boo\.$/, 'lanternghost', 'boo'], [/lantern looks back at him/i, 'lanternghost', 'boo'], [/I'm (paper|on fire)/i, 'lanternghost', 'show'],
  [/holds his breath/i, 'tanuki', 'statue'], [/Want to see the statue/i, 'tanuki', 'statue'], [/Have a leaflet/i, 'tanuki', 'paper'], [/It's a leaf\./i, 'tanuki', 'paper'], [/^Good evening, good evening/i, 'tanuki', 'spread'], [/opens his mouth, and nothing/i, 'tanuki', 'arms'], [/here's the money/i, 'tanuki', 'paper'],
  [/writes it down in ink|I'll put "yes"/i, 'inspector', 'jot'], [/Ought I to wave/i, 'inspector', 'wave'], [/holding one arm/i, 'crane', 'shiver'],
  [/He writes for a long time/i, 'urashima', 'look'], [/Tofu delivery/i, 'hitotsume', 'hush'], [/make me bow/i, 'kappa', 'no'], [/one of these left/i, 'kappa', 'cucumber'], [/That's me, whistling/i, 'teapot', 'sway'], [/I've been dancing/i, 'teapot', 'dance'], [/No whistling/i, 'zashiki', 'no'], [/I'm only looking at it/, 'zashiki', 'peek'], [/Yamabiko drinks/i, 'yamabiko', 'drink'],
]
/** What belongs to this line, played by whoever is there. Two gestures of one person come one after the other. */
export function cues(text: string, find: (id: string) => { act?(name: string): Promise<void>; feel?(text: string): void; turn?(how: string, after: number): void } | undefined) {
  saying(text); for (const who of bystanders(text)) find(who)?.feel?.(text) // the face, and what they look at, come with it (faces.ts)
  const t = turnOf(text); if (t) find(t.who)?.turn?.(t.how, t.after) // the drawing that belongs to it, once a visit (held.ts)
  const turns = new Map<string, Promise<void>>()
  for (const [re, who, act] of lines) if (re.test(text)) turns.set(who, (turns.get(who) ?? Promise.resolve()).then(() => find(who)?.act?.(act)))
}
