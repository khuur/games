import { nextSeat, type TableRules } from './types.ts'

export interface Bid {
  seat: number
  count: number
  /** 1 to 6. */
  face: number
}

/** How a round ended: everyone's dice, and who lost one. */
export interface Showdown {
  bid: Bid
  caller: number
  dice: number[][]
  /** How many dice really showed the face. */
  count: number
  loser: number
}

interface DiceState {
  dice: number[][]
  bid: Bid | null
  turn: number
  /** The round before this one. */
  showdown: Showdown | null
}

export interface DiceView {
  /** The player's own dice; nobody's for people who only watch. */
  own: number[]
  /** How many dice everyone has left. */
  counts: number[]
  bid: Bid | null
  turn: number
  showdown: Showdown | null
}

/** The move that calls the bid a lie; the others are bids. */
export const LIAR = 0
export const bidMove = (count: number, face: number) => [count, face]

/** A bid has to name more dice than the last one, or as many of a higher face. */
export const isHigher = (count: number, face: number, bid: Pick<Bid, 'count' | 'face'> | null) =>
  !bid || count > bid.count || (count === bid.count && face > bid.face)

const roll = (count: number, random: () => number) =>
  Array.from({ length: count }, () => 1 + Math.floor(random() * 6)).toSorted((a, b) => a - b)

const isOut = (dice: readonly number[][]) => dice.map((own) => own.length === 0)

export const liarsDice: TableRules<DiceState, DiceView> = {
  players: [2, 8],
  levels: ['5', '3'],
  deal(players, level, random) {
    const dice = Array.from({ length: players }, () => roll(Number(level), random))
    return { dice, bid: null, turn: 0, showdown: null }
  },
  turns: (state) => [state.turn],
  play(state, seat, move, random) {
    const { dice, bid } = state
    if (move === LIAR) {
      if (!bid) return null
      const count = dice.flat().filter((die) => die === bid.face).length
      const loser = count >= bid.count ? seat : bid.seat
      const next = dice.map((own, i) => roll(i === loser ? own.length - 1 : own.length, random))
      return {
        dice: next,
        bid: null,
        // The loser opens the next round, unless that was their last die.
        turn: next[loser].length ? loser : nextSeat(loser, isOut(next)),
        showdown: { bid, caller: seat, dice, count, loser },
      }
    }
    if (!Array.isArray(move) || move.length !== 2) return null
    const [count, face] = move
    if (!Number.isInteger(count) || count < 1 || count > dice.flat().length) return null
    if (!Number.isInteger(face) || face < 1 || face > 6 || !isHigher(count, face, bid)) return null
    return { ...state, bid: { seat, count, face }, turn: nextSeat(seat, isOut(dice)) }
  },
  winners({ dice }) {
    const left = dice.flatMap((own, seat) => (own.length ? [seat] : []))
    return left.length === 1 ? left : null
  },
  /** Their dice are gone, and with them their bid: the round goes on as if it had just begun. */
  withdraw(state, seat) {
    const dice = state.dice.with(seat, [])
    return {
      ...state,
      dice,
      bid: null,
      turn: state.turn === seat ? nextSeat(seat, isOut(dice)) : state.turn,
    }
  },
  view: ({ dice, bid, turn, showdown }, seat) => ({
    own: dice[seat] ?? [],
    counts: dice.map((own) => own.length),
    bid,
    turn,
    showdown,
  }),
}
