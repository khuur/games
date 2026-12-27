/** What a game needs to say about itself to be raced. */
export interface RaceRules<S> {
  /** A fresh game at one of the levels in the game's `raceLevels`; the same numbers deal the same puzzle. */
  deal: (level: string, random: () => number) => S
  /**
   * How far along the player is, from 0 to 1. Everyone sees it, the player included, so it must
   * not give away whether something is right where the game itself keeps quiet about that.
   */
  progress: (state: S) => number
  /**
   * Counts the mistakes that show the player what was right or wrong, for games where trying
   * everything would otherwise be the fastest way to win. Each one freezes the board for a moment.
   */
  slips?: (state: S) => number
  /** Set if losing the game puts the player out of the race, rather than being something to undo. */
  lossIsFinal?: boolean
}

export function checkedLevel<L>(level: unknown, isLevel: (value: unknown) => value is L): L {
  if (!isLevel(level)) throw new Error(`Unknown level: ${String(level)}`)
  return level
}

/** How many of the cells the player has to fill are filled. */
export function filledShare(givens: readonly unknown[], isFilled: (cell: number) => boolean): number {
  const blanks = givens.flatMap((given, cell) => (given ? [] : [cell]))
  return blanks.filter(isFilled).length / Math.max(1, blanks.length)
}
