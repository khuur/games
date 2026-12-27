import { isIndex, NOBODY, type TableRules } from './types.ts'

const MEN = 9
/** Moves in a row without a mill, once all men are placed, after which it is a draw. */
const QUIET_LIMIT = 100

/**
 * The 24 points lie on three squares, one inside the other: 0 to 7 clockwise from the top left
 * corner of the outer one, then the middle and the inner one. Odd ones are the middles of sides,
 * where lines join the squares.
 */
export const POINTS = 24

export interface MorrisState {
  points: number[]
  /** Men still to be placed. */
  hands: number[]
  /** With only three men left, they may go anywhere. */
  flying: boolean
  turn: number
  /** The player closed a mill and now takes a man. */
  taking: boolean
  last: number | null
  quiet: number
}

export const MILLS: readonly (readonly number[])[] = [
  ...[0, 8, 16].flatMap((ring) => [0, 2, 4, 6].map((p) => [ring + p, ring + p + 1, ring + ((p + 2) % 8)])),
  ...[1, 3, 5, 7].map((p) => [p, p + 8, p + 16]),
]

export function neighboursOf(point: number): number[] {
  const ring = point - (point % 8)
  const p = point % 8
  const across = p % 2 ? [point - 8, point + 8].filter((other) => other >= 0 && other < POINTS) : []
  return [ring + ((p + 1) % 8), ring + ((p + 7) % 8), ...across]
}

export const inMill = (points: readonly number[], point: number) =>
  MILLS.some((mill) => mill.includes(point) && mill.every((other) => points[other] === points[point]))

export const menOf = ({ points, hands }: Pick<MorrisState, 'points' | 'hands'>, seat: number) =>
  hands[seat] + points.filter((owner) => owner === seat).length

/** The opponent's men that may be taken: those outside mills, or any if all are in one. */
export function takeable({ points, turn }: MorrisState): number[] {
  const theirs = points.flatMap((owner, point) => (owner === 1 - turn ? [point] : []))
  const loose = theirs.filter((point) => !inMill(points, point))
  return loose.length ? loose : theirs
}

/** Where a man on the board may go. */
export function morrisTargets(state: MorrisState, from: number): number[] {
  const { points, turn, hands, flying } = state
  if (points[from] !== turn || hands[turn] > 0) return []
  const reach = flying && menOf(state, turn) === 3 ? points.map((_, point) => point) : neighboursOf(from)
  return reach.filter((point) => points[point] === NOBODY)
}

export const morris: TableRules<MorrisState, MorrisState> = {
  players: [2, 2],
  levels: ['flying', 'walking'],
  deal: (_players, level) => ({
    points: Array<number>(POINTS).fill(NOBODY),
    hands: [MEN, MEN],
    flying: level === 'flying',
    turn: 0,
    taking: false,
    last: null,
    quiet: 0,
  }),
  turns: (state) => [state.turn],
  play(state, seat, move) {
    const { points, hands } = state
    if (state.taking) {
      if (!isIndex(move, POINTS) || !takeable(state).includes(move)) return null
      return { ...state, points: points.with(move, NOBODY), taking: false, turn: 1 - seat, last: move, quiet: 0 }
    }
    let next: MorrisState
    let to: number
    if (hands[seat] > 0) {
      if (!isIndex(move, POINTS) || points[move] !== NOBODY) return null
      to = move
      next = { ...state, points: points.with(to, seat), hands: hands.with(seat, hands[seat] - 1), last: to }
    } else {
      if (!Array.isArray(move) || move.length !== 2 || !isIndex(move[0], POINTS)) return null
      to = move[1]
      if (!morrisTargets(state, move[0]).includes(to)) return null
      next = { ...state, points: points.with(move[0], NOBODY).with(to, seat), last: to, quiet: state.quiet + 1 }
    }
    return inMill(next.points, to) ? { ...next, taking: true } : { ...next, turn: 1 - seat }
  },
  winners(state) {
    const { turn, hands, points, taking, quiet } = state
    if (taking) return null
    if (menOf(state, turn) < 3) return [1 - turn]
    if (hands[turn] === 0 && !points.some((_, point) => morrisTargets(state, point).length)) return [1 - turn]
    return quiet >= QUIET_LIMIT ? [0, 1] : null
  },
  view: (state) => state,
}
