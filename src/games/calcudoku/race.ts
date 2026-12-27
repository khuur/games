import { checkedLevel, filledShare, type RaceRules } from '../../race/rules'
import { createGame, type CalcudokuState } from './gameState'
import { generatePuzzle, isLevelId, LEVELS } from './calcudoku'

export const calcudokuRace: RaceRules<CalcudokuState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  progress: ({ givens, values, solution }) => filledShare(givens, (cell) => values[cell] === solution[cell]),
  slips: ({ mistakes }) => mistakes,
}
