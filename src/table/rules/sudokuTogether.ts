import { generatePuzzle, isLevelId, LEVELS } from '../../games/sudoku/sudoku.ts'
import { isIndex, NOBODY, type TableRules } from './types.ts'

export const SUDOKU_LIVES = 5

interface SudokuState {
  players: number
  solution: number[]
  /** The digits on the board, 0 where one is missing. */
  values: number[]
  /** Who wrote each digit; NOBODY for those that were there from the start. */
  by: number[]
  lives: number
  last: { seat: number; cell: number; digit: number; right: boolean } | null
}

export type SudokuView = Omit<SudokuState, 'solution' | 'players'>

export const digitsBy = (by: readonly number[], seat: number) => by.filter((owner) => owner === seat).length

export const sudokuTogether: TableRules<SudokuState, SudokuView> = {
  players: [2, 4],
  team: true,
  levels: ['easy', 'medium', 'hard'],
  deal(players, id, random) {
    const { givens, solution } = generatePuzzle(LEVELS[isLevelId(id) ? id : 'easy'], random)
    return { players, solution, values: givens, by: givens.map(() => NOBODY), lives: SUDOKU_LIVES, last: null }
  },
  // Nobody waits for anybody.
  turns: (state) => Array.from({ length: state.players }, (_, seat) => seat),
  play(state, seat, move) {
    if (!Array.isArray(move) || move.length !== 2) return null
    const [cell, digit] = move
    if (!isIndex(cell, 81) || !isIndex(digit, 10) || digit === 0) return null
    // Someone else was quicker.
    if (state.values[cell]) return state
    const right = state.solution[cell] === digit
    const last = { seat, cell, digit, right }
    if (!right) return { ...state, lives: state.lives - 1, last }
    return { ...state, values: state.values.with(cell, digit), by: state.by.with(cell, seat), last }
  },
  winners({ players, values, lives }) {
    if (lives <= 0) return []
    return values.includes(0) ? null : Array.from({ length: players }, (_, seat) => seat)
  },
  // The others go on.
  withdraw: (state) => state,
  view: ({ values, by, lives, last, solution }, _seat, over) => ({ values: over ? solution : values, by, lives, last }),
}
