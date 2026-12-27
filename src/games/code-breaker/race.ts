import { checkedLevel, type RaceRules } from '../../race/rules'
import { isLevelId, LEVELS, randomCode } from './codeBreaker'
import { createGame, type CodeBreakerState } from './gameState'

export const codeBreakerRace: RaceRules<CodeBreakerState> = {
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    return createGame(levelId, randomCode(LEVELS[levelId], random))
  },
  // The best guess so far, with half a point for a right colour in the wrong place.
  progress: ({ guesses, secret }) =>
    Math.max(0, ...guesses.map(({ feedback }) => feedback.exact + feedback.near / 2)) / secret.length,
  lossIsFinal: true,
}
