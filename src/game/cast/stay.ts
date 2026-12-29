// Who sits down by the window with what you gave them, and the little they say there (story/stay.night). Nothing here is saved.
import type { Book } from '../story/parse'
import { kindOf } from './taste'

export const STAYERS = ['office', 'student', 'nurse', 'taxi', 'granny', 'baker', 'singer']
/** The evenings on which two guests may talk to each other. On the others the story does that itself. */
export const CHATTY = [3, 4, 5, 6, 9, 10]
export const NAMES: Record<string, string> = { office: 'The office worker', student: 'The student', nurse: 'The nurse', taxi: 'The taxi driver', granny: 'The old woman', baker: 'The baker', singer: 'The singer' }

const about = (item: string) => /^(pudding|oden_(konnyaku|egg|mochi))$/.test(item) ? 'wobble' : /^(dango|pan_melon|mikan|ramune|peach_drink)$/.test(item) ? 'sweet' : /^(hot|bowl|warm)$/.test(kindOf(item)) ? 'hot' : ''
const says = (book: Book, id: string) => (book.blocks[id] ?? []).flatMap((b) => (b.t === 'say' ? [[b.who, b.text] as const] : []))
const said = new Set<string>()
/** A line about what they hold, once each. After that null: only a happy noise is left. */
export function wordFrom(book: Book, who: string, item: string) {
  const id = `s_${who}_${about(item)}`, line = says(book, id)[0]; if (!line || said.has(id)) return null
  said.add(id); return line[1]
}
/** What these two have to say to each other, whoever of them sits. */
export const between = (book: Book, a: string, b: string) => says(book, 'p_' + [a, b].sort().join('_'))
