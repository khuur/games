import type { ComponentType } from 'react'
import type { RaceLevel } from '../games'

/** What a room needs to know about a game, whether it is a puzzle to race or played on one board. */
export interface RoomGame {
  id: string
  path: string
  title: string
  blurb: string
  group: 'versus' | 'together' | 'moves' | 'logic'
  Icon: ComponentType
  raceLevels: readonly RaceLevel[]
  /** The level picked along with the game; the second easiest if left out. */
  defaultLevel?: string
  raceNote?: string
  Help: ComponentType
  preload: () => Promise<unknown>
}

export const startingLevel = ({ defaultLevel, raceLevels, group }: RoomGame): string =>
  defaultLevel ?? raceLevels[group === 'versus' || group === 'together' ? 0 : Math.min(1, raceLevels.length - 1)].id
