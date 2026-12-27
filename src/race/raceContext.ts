import { createContext, use } from 'react'
import type { RaceReport } from './protocol'

/** The race a game is being played in. It stays the same for a whole round. */
export interface RaceSession {
  /** Tells this round apart from every other. */
  key: string
  level: string
  seed: number
  onProgress: (progress: number, outcome: RaceReport['outcome']) => void
  /** The player made a mistake that costs time. */
  onSlip: () => void
}

/** How the race stands, for the tiles above the board. */
export interface RaceStats {
  elapsedMs: number
  running: boolean
  place: number
  racers: number
}

export const RaceContext = createContext<RaceSession | null>(null)
export const RaceStatsContext = createContext<RaceStats | null>(null)

/** The race this game is part of, or null when playing alone. */
export const useRace = () => use(RaceContext)
export const useRaceStats = () => use(RaceStatsContext)
