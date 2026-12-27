import { checkedLevel, type RaceRules } from '../../race/rules'
import { createGame, type NonogramState } from './gameState'
import { FILLED, generatePuzzle, isLevelId, LEVELS } from './nonogram'

export const nonogramRace: RaceRules<NonogramState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  progress: ({ cells, solution }) =>
    cells.filter((cell) => cell === FILLED).length / solution.filter(Boolean).length,
  slips: ({ mistakes }) => mistakes,
}
