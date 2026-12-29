import { parseBook } from './parse'
const raw = import.meta.glob<string>('./*.night', { query: '?raw', import: 'default', eager: true })
export const book = parseBook(Object.fromEntries(Object.entries(raw).sort().map(([p, s]) => [p.slice(2, -6), s])))
