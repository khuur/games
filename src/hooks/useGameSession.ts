import { useEffect, useEffectEvent, useReducer, useRef, useState } from 'react'
import { useRace } from '../race/raceContext'
import { describeProgress, loadRaceGame, saveRaceGame } from '../race/raceGame'
import type { RaceRules } from '../race/rules'
import { usePageVisible } from './usePageVisible'
import { useStopwatch } from './useStopwatch'

/**
 * `stuck` means no legal moves are left (undo brings the game back to `playing`); `lost` ends the
 * game, as when a mine goes off.
 */
export type GameStatus = 'ready' | 'playing' | 'stuck' | 'lost' | 'won'

interface GameSessionOptions<S, A> {
  reducer: (state: S, action: A) => S
  /** A saved game (or a fresh one) and the time already spent on it. */
  load: () => { state: S; elapsedMs: number }
  save: (state: S, elapsedMs: number) => void
  /** How the game is raced. In a race its puzzle comes from the room, and the saved solo game is left alone. */
  raceRules: RaceRules<S>
  /** Stops the clock, for example while a dialog covers the game. */
  timerPaused: boolean
}

/**
 * What every game needs around its rules: a reducer, a clock that only runs while the game is
 * being played, and saving progress whenever it changes or the player leaves. In a race it deals
 * the room's puzzle instead and keeps the room posted.
 */
export function useGameSession<S extends { status: GameStatus }, A>({
  reducer,
  load,
  save,
  raceRules,
  timerPaused,
}: GameSessionOptions<S, A>) {
  const race = useRace()
  const [initial] = useState(() => (race ? loadRaceGame(race, raceRules) : load()))
  const [state, dispatch] = useReducer(reducer, initial.state)
  const visible = usePageVisible()
  const stopwatch = useStopwatch(state.status === 'playing' && visible && !timerPaused, initial.elapsedMs)

  const persist = useEffectEvent(() => {
    if (race) saveRaceGame(race, state, stopwatch.read())
    else save(state, stopwatch.read())
  })

  const slips = raceRules.slips?.(state) ?? 0
  const slipsSeen = useRef(slips)
  const tellRace = useEffectEvent(() => {
    if (!race) return
    const { progress, outcome } = describeProgress(state, raceRules)
    race.onProgress(progress, outcome)
    if (slips > slipsSeen.current) race.onSlip()
    slipsSeen.current = slips
  })

  useEffect(() => {
    persist()
    tellRace()
  }, [state])

  useEffect(() => {
    // The clock keeps moving between state changes, so save it whenever the game is left too.
    const saveIfHidden = () => {
      if (document.visibilityState === 'hidden') persist()
    }
    const saveNow = () => persist()
    document.addEventListener('visibilitychange', saveIfHidden)
    window.addEventListener('pagehide', saveNow)
    return () => {
      document.removeEventListener('visibilitychange', saveIfHidden)
      window.removeEventListener('pagehide', saveNow)
      persist()
    }
  }, [])

  return { state, dispatch, stopwatch }
}
