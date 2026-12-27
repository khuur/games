import { checkedLevel, filledShare, type RaceRules } from '../../race/rules'
import { createGame, type SkyscrapersState } from './gameState'
import { generatePuzzle, isLevelId, LEVELS } from './skyscrapers'

export const skyscrapersRace: RaceRules<SkyscrapersState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  progress: ({ givens, values, solution }) => filledShare(givens, (cell) => values[cell] === solution[cell]),
  slips: ({ mistakes }) => mistakes,
}
