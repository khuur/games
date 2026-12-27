import { checkedLevel, type RaceRules } from '../../race/rules'
import { generatePuzzle, isLevelId, LEVELS } from './bridges'
import { createGame, type BridgesState } from './gameState'

const total = (counts: readonly number[]) => counts.reduce((sum, count) => sum + count, 0)

export const bridgesRace: RaceRules<BridgesState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  // Bridges built, right or wrong: the game doesn't tell, so this doesn't either.
  progress: ({ counts, solution }) => total(counts) / total(solution),
}
