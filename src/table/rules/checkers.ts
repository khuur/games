import { NOBODY, type TableRules } from './types.ts'

const SIZE = 8
const CELLS = SIZE * SIZE
/** Moves in a row without a capture or a man moving, after which it is a draw. */
const QUIET_LIMIT = 80

export interface CheckersState {
  /** NOBODY, a seat for its man, or a seat + 2 for its king. Row by row; seat 0 starts at the bottom. */
  cells: number[]
  /** Kings go as far as they like. */
  flying: boolean
  turn: number
  /** The piece that has to go on capturing. */
  chain: number | null
  last: { from: number; to: number } | null
  quiet: number
}

export const ownerOf = (piece: number) => (piece === NOBODY ? NOBODY : piece % 2)
export const isKing = (piece: number) => piece >= 2

export interface Step {
  from: number
  to: number
  /** The cell of the piece it captures. */
  taken: number | null
}

const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const

function stepsFrom({ cells, flying }: CheckersState, from: number): Step[] {
  const piece = cells[from]
  const seat = ownerOf(piece)
  const forward = seat === 0 ? -1 : 1
  const steps: Step[] = []
  for (const [down, right] of DIAGONALS) {
    if (!isKing(piece) && down !== forward) continue
    let taken: number | null = null
    let row = Math.floor(from / SIZE) + down
    let column = (from % SIZE) + right
    for (let distance = 1; row >= 0 && row < SIZE && column >= 0 && column < SIZE; distance++, row += down, column += right) {
      const to = row * SIZE + column
      const reach = flying && isKing(piece)
      if (cells[to] === NOBODY) {
        if (!reach && distance > (taken === null ? 1 : 2)) break
        steps.push({ from, to, taken })
        if (!reach) break
      } else {
        // One piece can be jumped, if it is an opponent's with room behind it.
        if (taken !== null || ownerOf(cells[to]) === seat || (!reach && distance > 1)) break
        taken = to
      }
    }
  }
  return steps
}

/** Everything the player may do. If something can be captured, it has to be. */
export function checkersSteps(state: CheckersState): Step[] {
  const steps = state.cells.flatMap((piece, cell) =>
    ownerOf(piece) === state.turn && (state.chain === null || state.chain === cell) ? stepsFrom(state, cell) : [],
  )
  const captures = steps.filter((step) => step.taken !== null)
  return captures.length || state.chain !== null ? captures : steps
}

export const piecesOf = (cells: readonly number[], seat: number) => cells.filter((piece) => ownerOf(piece) === seat).length

export const checkers: TableRules<CheckersState, CheckersState> = {
  players: [2, 2],
  levels: ['classic', 'flying'],
  deal(_players, level) {
    const cells = Array.from({ length: CELLS }, (_, cell) => {
      const row = Math.floor(cell / SIZE)
      if ((row + cell) % 2 === 0) return NOBODY
      return row < 3 ? 1 : row > 4 ? 0 : NOBODY
    })
    return { cells, flying: level === 'flying', turn: 0, chain: null, last: null, quiet: 0 }
  },
  turns: (state) => [state.turn],
  play(state, seat, move) {
    if (!Array.isArray(move) || move.length !== 2) return null
    const [from, to] = move
    const step = checkersSteps(state).find((candidate) => candidate.from === from && candidate.to === to)
    if (!step) return null
    const piece = state.cells[from]
    const crowned = !isKing(piece) && Math.floor(to / SIZE) === (seat === 0 ? 0 : SIZE - 1)
    const cells = state.cells.with(from, NOBODY).with(to, crowned ? piece + 2 : piece)
    if (step.taken !== null) cells[step.taken] = NOBODY
    const next: CheckersState = {
      ...state,
      cells,
      last: { from, to },
      quiet: step.taken !== null || !isKing(piece) ? 0 : state.quiet + 1,
      chain: null,
    }
    // A capture goes on for as long as it can. Becoming a king ends it.
    if (step.taken !== null && !crowned && checkersSteps({ ...next, chain: to }).length) return { ...next, chain: to }
    return { ...next, turn: 1 - seat }
  },
  winners(state) {
    // Without pieces, or with all of them stuck, the player has lost.
    if (!checkersSteps(state).length) return [1 - state.turn]
    return state.quiet >= QUIET_LIMIT ? [0, 1] : null
  },
  view: (state) => state,
}
