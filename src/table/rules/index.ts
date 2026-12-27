import { checkers } from './checkers.ts'
import { dotsAndBoxes } from './dotsAndBoxes.ts'
import { fireworks } from './fireworks.ts'
import { fourInARow } from './fourInARow.ts'
import { liarsDice } from './liarsDice.ts'
import { mancala } from './mancala.ts'
import { minesTogether } from './minesTogether.ts'
import { morris } from './morris.ts'
import { pairs } from './pairs.ts'
import { reversi } from './reversi.ts'
import { seaBattle } from './seaBattle.ts'
import { sudokuTogether } from './sudokuTogether.ts'
import type { TableRules } from './types.ts'

/** The rules of every game played on one board, by the game's id. */
export const TABLE_RULES: Readonly<Record<string, TableRules>> = {
  'four-in-a-row': fourInARow,
  reversi,
  checkers,
  morris,
  mancala,
  'sea-battle': seaBattle,
  'dots-and-boxes': dotsAndBoxes,
  pairs,
  'liars-dice': liarsDice,
  'mines-together': minesTogether,
  'sudoku-together': sudokuTogether,
  fireworks,
}

/** The rules of a game, or undefined for the puzzles, which are raced. */
export const tableRules = (game: string): TableRules | undefined =>
  Object.hasOwn(TABLE_RULES, game) ? TABLE_RULES[game] : undefined
