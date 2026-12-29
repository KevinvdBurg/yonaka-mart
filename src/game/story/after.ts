import { test, type State } from './engine.ts'
/** What became of everybody, for the names at the end: in this order, one line each. The first line that fits the way it went is theirs, and an empty condition always fits. */
const lines: Record<string, [cond: string, text: string][]> = {
  student: [
    ['ending=keep', 'Has a camera, and wants everybody outside before they go home.'],
    ['ending=pass', 'Has a camera, and wants everybody outside before you go.'],
    ['', 'Has a camera. The parade can wait.'],
  ],
  office: [['mydish=egg', 'Comes on Tuesdays, for the egg. Brings his daughter.'], ['', 'Tried the daikon once, and went back to the egg.']],
  granny: [['', 'Taught the student her husband’s knot. It came undone.']],
  nurse: [['', 'Slept for eight hours, and told everybody.']],
  taxi: [['', 'Parks outside at four. Calls it a good spot.']],
  baker: [['', 'Comes in for bread that somebody else baked.']],
  singer: [['', 'Is on the radio on Thursdays, after the weather.']],
  child: [['', 'The littlest statue has a hat for the rain, and another for best.']],
  tanuki: [['tanuki=refuse', 'Paid with money again. Has had the receipt framed.'], ['', 'Pays for everybody on Fridays. By Monday some of it is leaves.']],
  kitsune: [['tk=credit', 'Shares a table with the tanuki. If you ask, the others are taken.'], ['', 'Pours two teas. Both cups come back empty.']],
  noppera: [['', 'Waves. Whoever’s at the till waves back. It can take a while.']],
  futakuchi: [['futa=six', 'Has six small portions, and nobody shouts.'], ['', 'Orders for one, and asks for two pairs of chopsticks.']],
  lanternghost: [['', 'Stands out of the draught, by the fridge.']],
  hitotsume: [['', 'Somebody ordered tofu. He came back to check.']],
  kappa: [['', 'Comes for cucumbers. The form says “river business”.']],
  urashima: [['ura=told|ura_kept', 'Writes the year on his hand every morning.'], ['', 'Asks for Peach Water. There’s always one in the fridge.']],
  yamabiko: [['', 'Shouts good evening from the hill. It carries as far as the stockroom.']],
  teapot: [['', 'Was put on the stove by mistake. There were words.']],
  zashiki: [['zashi=cracker', 'One rice cracker goes missing every night. That’s the rent.'], ['', 'Counts the stock after everyone else. Gets a different number.']],
  kasa: [
    ['kasa_bridge', 'Crosses the bridge now, if somebody goes first.'],
    ['kasa_notice', 'New notice at the railway stop. FOUND. ONE UMBRELLA, PATCHED. NOT GIVING IT BACK.'],
    ['kasa=hand', 'Lets people hold it now, if it isn’t raining.'],
    ['kasa=water', 'Has a saucer by the stand. It gets washed with the cups.'],
    ['', 'Has a sign on its stand. WORST UMBRELLA.'],
  ],
  inspector: [['insp_fed', 'Comes on the first of the month, off duty, to inspect the soup.'], ['', 'Comes on the first of the month. Has made a form for it.']],
  crane: [['crane_gift', 'Her white cloth hangs by the till. People ask what it costs. It isn’t for sale.'], ['', 'Takes her breaks sitting down. Everyone knocks.']],
  forgotten: [['', 'Came in on Thursday. Rice and tea.']],
  clerk: [
    ['ending=keep', 'Is back in the register, on a bit of tape, above you.'],
    ['ending=pass', 'Sits on the customers’ side. Gets up when the kettle whistles.'],
    ['', 'Has put your cup on the top shelf, so that nobody uses it.'],
  ],
  you: [
    ['ending=keep', 'Asleep upstairs. The sign says back soon.'],
    ['ending=pass', 'Left a note under the till. “The egg. Tuesdays.”'],
    ['', 'Walking with the parade, behind the snail.'],
  ],
}
export type Credit = { who: string; text: string }
/** For whoever is in the photograph; you come last. */
export const credits = (s: State, there: ReadonlySet<string>): Credit[] =>
  Object.entries(lines).filter(([who]) => there.has(who)).map(([who, ways]) => ({ who, text: ways.find(([c]) => !c || test(s, c))![1] }))
/** What the student calls out when all the names have been. */
export const shout = '“Look here, everybody! No, HERE. ...One, two...”'
