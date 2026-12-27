import type { RaceRules } from '../../race/rules'
import { createPuzzle, type WaterSortState } from './gameState'
import { clampColors, countComplete, generatePuzzle } from './waterSort'

export const waterSortRace: RaceRules<WaterSortState> = {
  deal: (level, random) => {
    const colors = clampColors(Number(level))
    const { tubes, minimum } = generatePuzzle(colors, random)
    return createPuzzle(colors, tubes, minimum)
  },
  progress: ({ tubes, colors }) => countComplete(tubes) / colors,
}
