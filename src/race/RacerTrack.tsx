import type { CSSProperties } from 'react'
import type { RacerView } from './protocol'
import { racerStatus } from './racerStatus'

interface RacerTrackProps {
  racer: RacerView
  isYou: boolean
  away: boolean
}

/** One racer's name and how far along they are. */
export function RacerTrack({ racer, isYou, away }: RacerTrackProps) {
  const state = racer.finishedMs !== null ? ' is-finished' : racer.out ? ' is-out' : ''
  return (
    <li className={`race-track${isYou ? ' is-you' : ''}${state}`} style={{ '--progress': racer.progress } as CSSProperties}>
      <span className="race-track-name">{isYou ? 'You' : racer.name}</span>
      <span className="race-track-status">{racerStatus(racer, away)}</span>
      <span className="race-track-bar" aria-hidden="true" />
    </li>
  )
}
