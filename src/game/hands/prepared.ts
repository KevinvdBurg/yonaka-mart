import { uniform } from 'three/tsl'
import type { State } from '../story/engine'

// doPrep replaces this array when the slip closes. Until then only the picture needs the crossed-off rows.
const crossed = new WeakMap<string[], string[]>()
export function crossOff(s: State, jobs: string[], count: number) {
  crossed.set(s.prep, jobs.slice(0, count))
}

export let kettleFull = false
export const polished = uniform(0)
export const trimmed = uniform(0)
export const skimmed = uniform(0)
export const wipedWindow = uniform(0)

export function showPrep(s?: State) {
  const jobs = s && (crossed.get(s.prep) ?? s.prep)
  kettleFull = jobs?.includes('kettle') ?? false
  polished.value = jobs?.includes('floor') && (s?.phase === 'dusk' || s?.phase === 'evening') && !s.shown.includes('footprints') ? 1 : 0
  trimmed.value = jobs?.includes('lanterns') ? 1 : 0
  skimmed.value = jobs?.includes('broth') ? 1 : 0
  wipedWindow.value = jobs?.includes('windows') ? 1 : 0
}
