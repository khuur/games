import { isIndex, leaders, nextSeat, NOBODY, type TableRules } from './types.ts'

export interface DotsState {
  /** Boxes per side. */
  size: number
  /** Who drew each line: first the rows of horizontal ones, then the rows of vertical ones. */
  lines: number[]
  boxes: number[]
  turn: number
  last: number | null
  out: boolean[]
}

/** The line above a box; a row further down is the line below it. */
export const horizontal = (size: number, row: number, column: number) => row * size + column
/** The line to the left of a box; a column further on is the line to its right. */
export const vertical = (size: number, row: number, column: number) => size * (size + 1) + row * (size + 1) + column

const sidesOf = (size: number, box: number) => {
  const row = Math.floor(box / size)
  const column = box % size
  return [
    horizontal(size, row, column),
    horizontal(size, row + 1, column),
    vertical(size, row, column),
    vertical(size, row, column + 1),
  ]
}

export const boxesOf = (boxes: readonly number[], seat: number) => boxes.filter((owner) => owner === seat).length

export const dotsAndBoxes: TableRules<DotsState, DotsState> = {
  players: [2, 4],
  levels: ['4', '5', '6'],
  deal(players, level) {
    const size = Number(level)
    return {
      size,
      lines: Array<number>(2 * size * (size + 1)).fill(NOBODY),
      boxes: Array<number>(size * size).fill(NOBODY),
      turn: 0,
      last: null,
      out: Array<boolean>(players).fill(false),
    }
  },
  turns: (state) => [state.turn],
  play(state, seat, line) {
    if (!isIndex(line, state.lines.length) || state.lines[line] !== NOBODY) return null
    const lines = state.lines.with(line, seat)
    const boxes = state.boxes.map((owner, box) =>
      owner === NOBODY && sidesOf(state.size, box).every((side) => lines[side] !== NOBODY) ? seat : owner,
    )
    // Closing a box earns another line.
    const closed = boxes.some((owner, box) => owner !== state.boxes[box])
    return { ...state, lines, boxes, last: line, turn: closed ? seat : nextSeat(seat, state.out) }
  },
  winners(state) {
    if (state.boxes.includes(NOBODY)) return null
    return leaders(state.out.map((_, seat) => boxesOf(state.boxes, seat)), state.out)
  },
  withdraw(state, seat) {
    const out = state.out.with(seat, true)
    return { ...state, out, turn: state.turn === seat ? nextSeat(seat, out) : state.turn }
  },
  view: (state) => state,
}
