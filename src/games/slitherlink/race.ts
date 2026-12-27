import { checkedLevel, type RaceRules } from '../../race/rules'
import { createGame, type SlitherlinkState } from './gameState'
import { generatePuzzle, isLevelId, LEVELS, LINE } from './slitherlink'

const countLines = (edges: readonly number[]) => edges.filter((edge) => edge === LINE).length

export const slitherlinkRace: RaceRules<SlitherlinkState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, generatePuzzle(LEVELS[levelId], random))
  },
  // Lines drawn, right or wrong: the game doesn't tell, so this doesn't either.
  progress: ({ edges, solution }) => countLines(edges) / countLines(solution),
}
