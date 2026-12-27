import { checkedLevel, type RaceRules } from '../../race/rules'
import { createGame, type PegState } from './gameState'
import { isBoardId } from './pegSolitaire'

export const pegRace: RaceRules<PegState> = {
  deal: (level) => createGame(checkedLevel(level, isBoardId)),
  // Every jump takes one peg, from all holes but one filled down to a single peg.
  progress: ({ pegs, history }) => history.length / (pegs.length - 2),
}
