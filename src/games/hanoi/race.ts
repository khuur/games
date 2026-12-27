import type { RaceRules } from '../../race/rules'
import { createGame, type GameState } from './gameState'
import { GOAL_TOWER } from './hanoi'

export const hanoiRace: RaceRules<GameState> = {
  deal: (level) => createGame(Number(level)),
  // Disks that are home for good: the biggest ones, in order, at the bottom of the goal tower.
  progress: ({ towers, diskCount }) => {
    const misplaced = towers[GOAL_TOWER].findIndex((disk, height) => disk !== diskCount - height)
    return (misplaced === -1 ? towers[GOAL_TOWER].length : misplaced) / diskCount
  },
}
