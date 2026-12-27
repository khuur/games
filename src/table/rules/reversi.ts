import { isIndex, leaders, NOBODY, type TableRules } from './types.ts'

export interface ReversiState {
  size: number
  cells: number[]
  turn: number
  last: number | null
  /** Someone who had to pass just now, because no move was open to them. */
  passed: number | null
}

const DIRECTIONS = [-1, 0, 1].flatMap((down) => [-1, 0, 1].map((right) => [down, right])).filter(([d, r]) => d || r)

/** The discs a move would turn over; without any, it isn't allowed. */
export function flipsFor({ size, cells }: Pick<ReversiState, 'size' | 'cells'>, seat: number, cell: number): number[] {
  if (cells[cell] !== NOBODY) return []
  const row = Math.floor(cell / size)
  const column = cell % size
  return DIRECTIONS.flatMap(([down, right]) => {
    const between: number[] = []
    for (let step = 1; ; step++) {
      const r = row + down * step
      const c = column + right * step
      if (r < 0 || r >= size || c < 0 || c >= size) return []
      const owner = cells[r * size + c]
      if (owner === NOBODY) return []
      if (owner === seat) return between
      between.push(r * size + c)
    }
  })
}

const canMove = (state: Pick<ReversiState, 'size' | 'cells'>, seat: number) =>
  state.cells.some((_, cell) => flipsFor(state, seat, cell).length > 0)

export const countOf = (cells: readonly number[], seat: number) => cells.filter((owner) => owner === seat).length

export const reversi: TableRules<ReversiState, ReversiState> = {
  players: [2, 2],
  levels: ['8', '6'],
  deal(_players, level) {
    const size = Number(level)
    const cells = Array<number>(size * size).fill(NOBODY)
    const middle = (size / 2 - 1) * size + size / 2 - 1
    cells[middle] = cells[middle + size + 1] = 1
    cells[middle + 1] = cells[middle + size] = 0
    return { size, cells, turn: 0, last: null, passed: null }
  },
  turns: (state) => [state.turn],
  play(state, seat, cell) {
    const flips = isIndex(cell, state.cells.length) ? flipsFor(state, seat, cell) : []
    if (!flips.length) return null
    const turned = new Set([cell, ...flips])
    const cells = state.cells.map((owner, i) => (turned.has(i) ? seat : owner))
    const next = { ...state, cells, last: cell as number, turn: 1 - seat, passed: null }
    return canMove(next, 1 - seat) || !canMove(next, seat) ? next : { ...next, turn: seat, passed: 1 - seat }
  },
  winners(state) {
    if (canMove(state, 0) || canMove(state, 1)) return null
    return leaders([0, 1].map((seat) => countOf(state.cells, seat)), [false, false])
  },
  view: (state) => state,
}
