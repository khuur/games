import { isIndex, leaders, nextSeat, NOBODY, shuffled, type TableRules } from './types.ts'

interface PairsState {
  /** The picture on each card; every picture is there twice. */
  cards: number[]
  /** Who found each card, or NOBODY. */
  taken: number[]
  /** The card this turn started with, while its partner is being looked for. */
  open: number | null
  /** The last two that didn't match. They stay up until the next two are, so everyone gets to see them. */
  missed: number[]
  turn: number
  out: boolean[]
}

export interface PairsView extends Omit<PairsState, 'cards'> {
  /** The pictures that are face up, and null for cards that are face down. */
  cards: (number | null)[]
}

export const pairsOf = (taken: readonly number[], seat: number) => taken.filter((owner) => owner === seat).length / 2

export const pairs: TableRules<PairsState, PairsView> = {
  players: [2, 8],
  levels: ['24', '16', '36'],
  deal(players, level, random) {
    const count = Number(level)
    return {
      cards: shuffled(Array.from({ length: count }, (_, i) => i >> 1), random),
      taken: Array<number>(count).fill(NOBODY),
      open: null,
      missed: [],
      turn: 0,
      out: Array<boolean>(players).fill(false),
    }
  },
  turns: (state) => [state.turn],
  play(state, seat, card) {
    const { cards, taken, open } = state
    if (!isIndex(card, cards.length) || taken[card] !== NOBODY || card === open) return null
    if (open === null) return { ...state, open: card }
    // A pair earns another turn.
    if (cards[card] === cards[open]) {
      return { ...state, taken: taken.with(card, seat).with(open, seat), open: null, missed: [] }
    }
    return { ...state, open: null, missed: [open, card], turn: nextSeat(seat, state.out) }
  },
  winners(state) {
    if (state.taken.includes(NOBODY)) return null
    return leaders(state.out.map((_, seat) => pairsOf(state.taken, seat)), state.out)
  },
  withdraw(state, seat) {
    const out = state.out.with(seat, true)
    return state.turn === seat ? { ...state, out, open: null, turn: nextSeat(seat, out) } : { ...state, out }
  },
  view(state, _seat, over) {
    const { cards, taken, open, missed } = state
    const isUp = (card: number) => over || taken[card] !== NOBODY || card === open || missed.includes(card)
    return { ...state, cards: cards.map((picture, card) => (isUp(card) ? picture : null)) }
  },
}
