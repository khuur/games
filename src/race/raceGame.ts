import { seededRandom } from '../lib/random'
import { readTabStored, writeTabStored } from '../lib/storage'
import type { RaceReport } from './protocol'
import type { RaceSession } from './raceContext'
import type { RaceRules } from './rules'

const GAME_KEY = 'race:game'

interface SavedRaceGame {
  key: string
  state: unknown
  elapsedMs: number
}

const isSavedRaceGame = (value: unknown): value is SavedRaceGame =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as SavedRaceGame).key === 'string' &&
  typeof (value as SavedRaceGame).elapsedMs === 'number'

/** Deals a round's puzzle, or picks it up where it was if the page was reloaded or left for a moment. */
export function loadRaceGame<S>(race: Pick<RaceSession, 'key' | 'level' | 'seed'>, rules: RaceRules<S>) {
  const saved = readTabStored<SavedRaceGame | null>(GAME_KEY, null, isSavedRaceGame)
  // The key names one round in one room, so what is saved under it is this very game's state.
  if (saved?.key === race.key) return { state: saved.state as S, elapsedMs: saved.elapsedMs }
  return { state: rules.deal(race.level, seededRandom(race.seed)), elapsedMs: 0 }
}

/** Kept apart from the saved solo games, and only in this tab: two tabs can be two players. */
export function saveRaceGame(race: Pick<RaceSession, 'key'>, state: unknown, elapsedMs: number): void {
  writeTabStored(GAME_KEY, { key: race.key, state, elapsedMs } satisfies SavedRaceGame)
}

/** What to tell the others about a game. Only a solved puzzle ever shows as complete. */
export function describeProgress<S extends { status: string }>(
  state: S,
  rules: RaceRules<S>,
): Omit<RaceReport, 'round'> {
  if (state.status === 'won') return { progress: 1, outcome: 'solved' }
  const progress = Math.min(0.99, Math.max(0, rules.progress(state)))
  return { progress, outcome: state.status === 'lost' && rules.lossIsFinal ? 'out' : null }
}
