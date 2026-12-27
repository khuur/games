import { checkedLevel, type RaceRules } from '../../race/rules'
import { createGame, type QueensState } from './gameState'
import { generatePuzzle, isLevelId, LEVELS, QUEEN } from './queens'

export const queensRace: RaceRules<QueensState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  progress: ({ marks, solution }) => marks.filter((mark) => mark === QUEEN).length / solution.length,
  slips: ({ mistakes }) => mistakes,
}
