import { checkedLevel, type RaceRules } from '../../race/rules'
import { createGame, type StarBattleState } from './gameState'
import { generatePuzzle, isLevelId, LEVELS, STAR } from './starBattle'

export const starBattleRace: RaceRules<StarBattleState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  progress: ({ marks, solution }) => marks.filter((mark) => mark === STAR).length / solution.length,
  slips: ({ mistakes }) => mistakes,
}
