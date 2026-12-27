import { Snowflake } from 'lucide-react'
import { Suspense, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { LoadError } from '../components/LoadError'
import type { GameInfo } from '../games'
import { formatTime } from '../lib/format'
import { sound } from '../lib/sound'
import { isDecided, placeOf, type RoomView, type RoundView } from './protocol'
import { RaceContext, RaceStatsContext, type RaceSession } from './raceContext'
import { RacerTrack } from './RacerTrack'
import { RaceResults } from './RaceResults'
import { roomClient } from './roomClient'

/** What a mistake costs, in the games that would otherwise reward trying everything. */
const FREEZE_MS = 5000
/** Leaves the winning move a moment on the board before the results, like a solo win. */
const RESULTS_DELAY_MS = 1600

interface RaceRoundProps {
  room: RoomView
  round: RoundView
  game: GameInfo
  offline: boolean
  error: string | null
  paused: boolean
}

/** One race: countdown, the game itself with everyone's progress above it, and the results. */
export function RaceRound({ room, round, game, offline, error, paused }: RaceRoundProps) {
  const [started, setStarted] = useState(() => roomClient.now() >= round.startAt)
  const [frozenUntil, setFrozenUntil] = useState<number | null>(null)
  const [dialog, setDialog] = useState<'results' | 'give-up' | null>(null)
  const focusBeforeFreeze = useRef<HTMLElement | null>(null)

  const me = round.racers.find((racer) => racer.id === room.you)!
  const winner = round.racers.find((racer) => racer.id === round.winnerId)
  const iWon = winner === me
  const racing = me.finishedMs === null && !me.out
  const decided = isDecided(round)
  const frozen = frozenUntil !== null

  useEffect(() => {
    if (started) return
    const timer = setTimeout(() => setStarted(true), Math.max(0, round.startAt - roomClient.now()))
    return () => clearTimeout(timer)
  }, [started, round.startAt])

  useEffect(() => {
    if (frozenUntil === null) return
    const timer = setTimeout(() => setFrozenUntil(null), Math.max(0, frozenUntil - Date.now()))
    return () => {
      clearTimeout(timer)
      // The frozen board can't hold the focus; keyboard players get their place back.
      requestAnimationFrame(() => focusBeforeFreeze.current?.focus())
    }
  }, [frozenUntil])

  // The results come up when it is over for this player: solved, out, or the last one left.
  const over = !racing || iWon
  useEffect(() => {
    if (!over) return
    const timer = setTimeout(() => setDialog('results'), RESULTS_DELAY_MS)
    return () => clearTimeout(timer)
  }, [over])

  const beaten = racing && winner !== undefined && !iWon
  const hearOfDefeat = useEffectEvent(() => sound.lose())
  useEffect(() => {
    if (beaten) hearOfDefeat()
  }, [beaten])

  const freeze = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) focusBeforeFreeze.current = document.activeElement
    setFrozenUntil(Date.now() + FREEZE_MS)
  }, [])

  const session = useMemo<RaceSession>(
    () => ({
      key: `${room.code}:${round.number}:${round.seed}`,
      level: round.level,
      seed: round.seed,
      onProgress: (progress, outcome) => roomClient.report({ round: round.number, progress, outcome }),
      onSlip: freeze,
    }),
    [room.code, round.number, round.level, round.seed, freeze],
  )

  const giveUp = () => {
    setDialog(null)
    roomClient.report({ round: round.number, progress: me.progress, outcome: 'out' })
  }

  const place = placeOf(me, round)
  const news = (() => {
    if (offline) return 'Connection lost. Reconnecting…'
    if (error) return error
    if (iWon) return me.finishedMs === null ? 'Everyone else is out: you win!' : `You won in ${formatTime(me.finishedMs, true)}!`
    if (winner) {
      const how = winner.finishedMs === null ? `${winner.name} wins.` : `${winner.name} won in ${formatTime(winner.finishedMs, true)}.`
      return racing ? `${how} You can still finish.` : how
    }
    if (me.out) return 'You are out. The race goes on.'
    return 'The first to solve it wins.'
  })()

  return (
    <>
      <section className="race-bar" aria-label="Race">
        <ul className="race-tracks">
          {round.racers.map((racer) => (
            <RacerTrack
              key={racer.id}
              racer={racer}
              isYou={racer === me}
              // Someone who isn't in the room any more has left it.
              away={room.players.find((player) => player.id === racer.id)?.away ?? false}
            />
          ))}
        </ul>
        <div className="race-news">
          <p role="status" className={beaten || offline || error ? 'is-error' : iWon ? 'is-success' : undefined}>
            {news}
          </p>
          {over ? (
            <button type="button" className="button button-primary" onClick={() => setDialog('results')}>
              Results
            </button>
          ) : (
            <button type="button" className="button" onClick={() => setDialog('give-up')} disabled={!started}>
              Give up
            </button>
          )}
        </div>
      </section>

      <div className="race-stage">
        {/* Dealt and drawn during the countdown, but out of sight, so every device starts on time. */}
        <div className={`race-game${started ? '' : ' is-hidden'}${frozen ? ' is-frozen' : ''}`} inert={!started || frozen}>
          <RaceContext value={session}>
            <RaceClock startAt={round.startAt} stoppedMs={me.finishedMs} running={started && racing} place={place} racers={round.racers.length}>
              <LoadError>
                <Suspense fallback={<div className="game-loading" aria-busy="true" />}>
                  <game.Game paused={paused || !started || frozen || dialog !== null} />
                </Suspense>
              </LoadError>
            </RaceClock>
          </RaceContext>
        </div>
        {!started && <Countdown until={round.startAt} title={game.title} level={game.raceLevels.find(({ id }) => id === round.level)?.name} />}
        {frozenUntil !== null && <Freeze key={frozenUntil} until={frozenUntil} />}
      </div>

      {dialog === 'results' && <RaceResults room={room} round={round} decided={decided} onClose={() => setDialog(null)} />}
      {dialog === 'give-up' && (
        <ConfirmDialog
          title="Give up this race?"
          message="You will be out until the next one."
          confirmLabel="Give up"
          onConfirm={giveUp}
          onCancel={() => setDialog(null)}
        />
      )}
    </>
  )
}

/** Runs the race clock for the tiles above the board, without redrawing the game on every tick. */
function RaceClock({
  startAt,
  stoppedMs,
  running,
  place,
  racers,
  children,
}: {
  startAt: number
  stoppedMs: number | null
  running: boolean
  place: number
  racers: number
  children: ReactNode
}) {
  const [now, setNow] = useState(roomClient.now)
  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => setNow(roomClient.now()), 250)
    return () => clearInterval(interval)
  }, [running])
  const elapsedMs = stoppedMs ?? Math.max(0, now - startAt)
  const stats = useMemo(() => ({ elapsedMs, running, place, racers }), [elapsedMs, running, place, racers])
  return <RaceStatsContext value={stats}>{children}</RaceStatsContext>
}

/** Whole seconds left until a moment, by the given clock. */
function useSecondsLeft(until: number, clock: () => number): number {
  const [left, setLeft] = useState(() => Math.ceil((until - clock()) / 1000))
  const tick = useEffectEvent(() => setLeft(Math.ceil((until - clock()) / 1000)))
  useEffect(() => {
    const interval = setInterval(() => tick(), 100)
    return () => clearInterval(interval)
  }, [])
  return Math.max(1, left)
}

function Countdown({ until, title, level }: { until: number; title: string; level?: string }) {
  const seconds = useSecondsLeft(until, roomClient.now)
  useEffect(() => {
    if (seconds <= 3) sound.peg(3 - seconds)
  }, [seconds])
  return (
    <div className="race-countdown" role="timer">
      <p>
        <strong>{title}</strong>
        {level && ` · ${level}`}
      </p>
      <span key={seconds} className="race-countdown-number">
        {seconds}
      </span>
    </div>
  )
}

function Freeze({ until }: { until: number }) {
  const seconds = useSecondsLeft(until, Date.now)
  return (
    <div className="race-freeze">
      <p role="alert">
        <Snowflake aria-hidden="true" />
        <span>Mistake! The board is frozen.</span>
      </p>
      <span className="race-countdown-number" aria-hidden="true">
        {seconds}
      </span>
    </div>
  )
}
