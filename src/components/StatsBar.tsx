import type { GameStatus } from '../hooks/useGameSession'
import { formatTime } from '../lib/format'
import { useRaceStats } from '../race/raceContext'

interface StatsBarProps {
  /** The first tile, usually moves against the minimum. */
  progress: { label: string; value: string; note: string }
  elapsedMs: number
  status: GameStatus
  timerPaused: boolean
  bestTimeMs?: number
  /** Second line of the "Best" tile, e.g. "Fewest moves 7". */
  bestNote: string
}

const ORDINALS = new Intl.PluralRules('en', { type: 'ordinal' })
const SUFFIXES: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'st', two: 'nd', few: 'rd' }
const ordinal = (place: number) => `${place}${SUFFIXES[ORDINALS.select(place)] ?? 'th'}`

export function StatsBar({ progress, elapsedMs, status, timerPaused, bestTimeMs, bestNote }: StatsBarProps) {
  const race = useRaceStats()
  if (race) {
    return (
      <section className="stats" aria-label="Statistics">
        <Stat label={progress.label} value={progress.value} note={progress.note} />
        <Stat label="Race time" value={formatTime(race.elapsedMs)} note={race.running ? '' : 'Stopped'} />
        <Stat label="Place" value={ordinal(race.place)} note={`of ${race.racers}`} />
      </section>
    )
  }

  let timeNote = ''
  if (status === 'ready') timeNote = 'Not started'
  else if (status === 'stuck' || status === 'lost') timeNote = 'Stopped'
  else if (status === 'playing' && timerPaused) timeNote = 'Paused'

  return (
    <section className="stats" aria-label="Statistics">
      <Stat label={progress.label} value={progress.value} note={progress.note} />
      <Stat label="Time" value={formatTime(elapsedMs)} note={timeNote} />
      <Stat
        label="Best"
        value={bestTimeMs === undefined ? '–' : formatTime(bestTimeMs, true)}
        note={bestTimeMs === undefined ? 'None yet' : bestNote}
      />
    </section>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-note">{note || '\u00a0'}</span>
    </div>
  )
}
