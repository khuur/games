import { checkedLevel, filledShare, type RaceRules } from '../../race/rules'
import { createGame, type TakuzuState } from './gameState'
import { generatePuzzle, isLevelId, LEVELS } from './takuzu'

export const takuzuRace: RaceRules<TakuzuState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  // Cells filled, right or wrong: the game doesn't tell, so this doesn't either.
  progress: ({ givens, cells }) => filledShare(givens, (cell) => Boolean(cells[cell])),
}
