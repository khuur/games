import type { RaceRules } from '../../race/rules'
import { clampSize, generatePuzzle, puzzleTarget } from './fifteen'
import { createPuzzle, type FifteenState } from './gameState'

export const fifteenRace: RaceRules<FifteenState> = {
  deal: (level, random) => {
    const size = clampSize(Number(level))
    const start = generatePuzzle(size, random)
    return createPuzzle(size, start, puzzleTarget(start, size))
  },
  progress: ({ tiles }) => tiles.filter((tile, place) => tile === place + 1).length / (tiles.length - 1),
}
