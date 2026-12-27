import { dotsAndBoxes } from './dotsAndBoxes.ts'
import { fourInARow } from './fourInARow.ts'
import { liarsDice } from './liarsDice.ts'
import { pairs } from './pairs.ts'
import { reversi } from './reversi.ts'
import { seaBattle } from './seaBattle.ts'
import type { TableRules } from './types.ts'

/** The rules of every game played against each other, by the game's id. */
export const TABLE_RULES: Readonly<Record<string, TableRules>> = {
  'four-in-a-row': fourInARow,
  reversi,
  'sea-battle': seaBattle,
  'dots-and-boxes': dotsAndBoxes,
  pairs,
  'liars-dice': liarsDice,
}

/** The rules of a game, or undefined for the puzzles, which are raced. */
export const tableRules = (game: string): TableRules | undefined =>
  Object.hasOwn(TABLE_RULES, game) ? TABLE_RULES[game] : undefined
