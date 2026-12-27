import { checkedLevel, filledShare, type RaceRules } from '../../race/rules'
import { createGame, type SudokuState } from './gameState'
import { generatePuzzle, isLevelId, LEVELS } from './sudoku'

export const sudokuRace: RaceRules<SudokuState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  progress: ({ givens, values, solution }) => filledShare(givens, (cell) => values[cell] === solution[cell]),
  slips: ({ mistakes }) => mistakes,
}
