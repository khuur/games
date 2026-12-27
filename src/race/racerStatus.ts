import { formatTime } from '../lib/format'
import type { RacerView } from './protocol'

/** How a racer is doing, in a word: a time, a percentage, or that they are out. */
export function racerStatus(racer: RacerView, away = false): string {
  if (racer.finishedMs !== null) return formatTime(racer.finishedMs, true)
  if (racer.out) return 'Out'
  return away ? 'Away' : `${Math.round(racer.progress * 100)}%`
}
