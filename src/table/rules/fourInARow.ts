import { isIndex, NOBODY, type TableRules } from './types.ts'

export interface FourState {
  columns: number
  rows: number
  /** Whose disc is where, row by row from the top. */
  cells: number[]
  turn: number
  /** The cell of the latest disc. */
  last: number | null
  /** The cells of the winning line. */
  line: number[] | null
}

const SIZES: Record<string, [columns: number, rows: number]> = { classic: [7, 6], large: [9, 7] }

/** The cell a disc dropped into a column ends up in, or null if the column is full. */
export function landingCell({ columns, rows, cells }: FourState, column: number): number | null {
  for (let row = rows - 1; row >= 0; row--) {
    if (cells[row * columns + column] === NOBODY) return row * columns + column
  }
  return null
}

/** Four or more in a row through a cell. */
function lineThrough({ columns, rows, cells }: FourState, cell: number): number[] | null {
  const owner = cells[cell]
  const row = Math.floor(cell / columns)
  const column = cell % columns
  for (const [down, right] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [cell]
    for (const way of [1, -1]) {
      for (let step = way; ; step += way) {
        const r = row + down * step
        const c = column + right * step
        if (r < 0 || r >= rows || c < 0 || c >= columns || cells[r * columns + c] !== owner) break
        line.push(r * columns + c)
      }
    }
    if (line.length >= 4) return line
  }
  return null
}

export const fourInARow: TableRules<FourState, FourState> = {
  players: [2, 2],
  levels: ['classic', 'large'],
  deal(_players, level) {
    const [columns, rows] = SIZES[level]
    return { columns, rows, cells: Array<number>(columns * rows).fill(NOBODY), turn: 0, last: null, line: null }
  },
  turns: (state) => [state.turn],
  play(state, seat, column) {
    const cell = isIndex(column, state.columns) ? landingCell(state, column) : null
    if (cell === null) return null
    const next = { ...state, cells: state.cells.with(cell, seat), turn: 1 - seat, last: cell }
    return { ...next, line: lineThrough(next, cell) }
  },
  winners(state) {
    if (state.line) return [state.cells[state.line[0]]]
    return state.cells.includes(NOBODY) ? null : [0, 1]
  },
  view: (state) => state,
}
