import type { RaceRules } from '../../race/rules'
import { createPuzzle, type LightsOutState } from './gameState'
import { clampSize, generatePuzzle } from './lightsOut'

export const lightsOutRace: RaceRules<LightsOutState> = {
  deal: (level, random) => {
    const size = clampSize(Number(level))
    return createPuzzle(size, generatePuzzle(size, random))
  },
  progress: ({ lights }) => lights.filter((on) => !on).length / lights.length,
}
