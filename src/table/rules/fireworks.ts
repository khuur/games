import { isIndex, shuffled, type TableMove, type TableRules } from './types.ts'

export const COLOURS = 5
export const RANKS = 5
/** How often each rank is there per colour, from 1 to 5. */
export const COPIES = [3, 2, 2, 2, 1]
export const MAX_CLUES = 8
export const FUSES = 3
const ALL = 0b11111

/** What a move starts with. Clues go on with a seat and a colour (0 to 4) or a rank (1 to 5). */
export const PLAY = 0
export const DISCARD = 1
export const COLOUR_CLUE = 2
export const RANK_CLUE = 3

interface Card {
  /** Only tells cards apart; they are numbered as they are drawn. */
  id: number
  colour: number
  rank: number
  /** What its holder can't rule out after the clues so far, a bit per colour and per rank. */
  colours: number
  ranks: number
}

export type FireworksAction =
  | { kind: 'play'; seat: number; colour: number; rank: number; fits: boolean }
  | { kind: 'discard'; seat: number; colour: number; rank: number }
  | { kind: 'clue'; seat: number; to: number; colour: number | null; rank: number | null; cards: number[] }

interface FireworksState {
  goal: number
  /** The top card is the last one. */
  deck: Card[]
  hands: Card[][]
  /** How far each colour has got. */
  piles: number[]
  discards: { colour: number; rank: number }[]
  clues: number
  fuses: number
  turn: number
  /** Turns left once the deck has run out. */
  turnsLeft: number | null
  last: FireworksAction | null
}

/** A card as a player sees it: their own only by its clues. */
export type CardView = Omit<Card, 'colour' | 'rank'> & { colour: number | null; rank: number | null }

export interface FireworksView extends Omit<FireworksState, 'deck' | 'hands'> {
  deck: number
  hands: CardView[][]
}

export const scoreOf = (piles: readonly number[]) => piles.reduce((sum, height) => sum + height, 0)

const isPicked = (card: Pick<Card, 'colour' | 'rank'>, colour: number | null, rank: number | null) =>
  colour !== null ? card.colour === colour : card.rank === rank

function giveClue(state: FireworksState, seat: number, to: number, colour: number | null, rank: number | null): FireworksState | null {
  if (state.clues < 1 || to === seat || !isIndex(to, state.hands.length)) return null
  const cards = state.hands[to].filter((card) => isPicked(card, colour, rank)).map((card) => card.id)
  if (!cards.length) return null
  // The cards that weren't pointed at learn something, too.
  const bit = 1 << (colour ?? rank! - 1)
  const narrow = (mask: number, picked: boolean) => (picked ? bit : mask & ~bit)
  const hand = state.hands[to].map((card) => {
    const picked = cards.includes(card.id)
    return colour !== null ? { ...card, colours: narrow(card.colours, picked) } : { ...card, ranks: narrow(card.ranks, picked) }
  })
  return {
    ...state,
    clues: state.clues - 1,
    hands: state.hands.with(to, hand),
    last: { kind: 'clue', seat, to, colour, rank, cards },
  }
}

/** Takes a card out of the hand and draws another. */
function takeCard(state: FireworksState, seat: number, index: number, fate: 'play' | 'discard'): FireworksState | null {
  const card = state.hands[seat][index]
  if (!card || (fate === 'discard' && state.clues >= MAX_CLUES)) return null
  const { colour, rank } = card
  const drawn = state.deck.at(-1)
  const hand = state.hands[seat].filter((other) => other !== card)
  const next = { ...state, deck: state.deck.slice(0, -1), hands: state.hands.with(seat, drawn ? [...hand, drawn] : hand) }
  if (fate === 'discard') {
    return {
      ...next,
      clues: state.clues + 1,
      discards: [...state.discards, { colour, rank }],
      last: { kind: 'discard', seat, colour, rank },
    }
  }
  const fits = state.piles[colour] === rank - 1
  const last = { kind: 'play' as const, seat, colour, rank, fits }
  if (!fits) return { ...next, fuses: state.fuses - 1, discards: [...state.discards, { colour, rank }], last }
  // Finishing a colour earns a clue.
  const clues = rank === RANKS ? Math.min(MAX_CLUES, state.clues + 1) : state.clues
  return { ...next, clues, piles: state.piles.with(colour, rank), last }
}

function act(state: FireworksState, seat: number, move: TableMove): FireworksState | null {
  if (!Array.isArray(move)) return null
  const [kind, target, value] = move
  if (move.length === 2 && (kind === PLAY || kind === DISCARD)) return takeCard(state, seat, target, kind === PLAY ? 'play' : 'discard')
  if (move.length !== 3) return null
  if (kind === COLOUR_CLUE && isIndex(value, COLOURS)) return giveClue(state, seat, target, value, null)
  if (kind === RANK_CLUE && isIndex(value, RANKS + 1) && value > 0) return giveClue(state, seat, target, null, value)
  return null
}

export const fireworks: TableRules<FireworksState, FireworksView> = {
  players: [2, 4],
  team: true,
  /** The points to reach. */
  levels: ['15', '20', '25'],
  deal(players, level, random) {
    const faces = Array.from({ length: COLOURS }, (_, colour) =>
      COPIES.flatMap((copies, i) => Array.from({ length: copies }, () => ({ colour, rank: i + 1 }))),
    ).flat()
    const deck = shuffled(faces, random).map((face, i, all) => ({ ...face, id: all.length - i, colours: ALL, ranks: ALL }))
    const size = players > 3 ? 4 : 5
    const hands = Array.from({ length: players }, () => deck.splice(-size))
    return {
      goal: Number(level),
      deck,
      hands,
      piles: Array<number>(COLOURS).fill(0),
      discards: [],
      clues: MAX_CLUES,
      fuses: FUSES,
      turn: 0,
      turnsLeft: null,
      last: null,
    }
  },
  turns: (state) => [state.turn],
  play(state, seat, move) {
    const next = act(state, seat, move)
    if (!next) return null
    // Everyone gets one more turn after the last card is drawn.
    const turnsLeft = state.turnsLeft !== null ? state.turnsLeft - 1 : next.deck.length ? null : state.hands.length
    return { ...next, turnsLeft, turn: (seat + 1) % state.hands.length }
  },
  winners({ piles, goal, fuses, turnsLeft, hands }) {
    if (scoreOf(piles) >= goal) return hands.map((_, seat) => seat)
    return fuses <= 0 || turnsLeft === 0 ? [] : null
  },
  view({ deck, hands, ...rest }, seat, over) {
    return {
      ...rest,
      deck: deck.length,
      hands: hands.map((hand, holder) =>
        // People who watch might tell, so they see no more than the holders do.
        hand.map((card) => (over || (seat >= 0 && holder !== seat) ? card : { ...card, colour: null, rank: null })),
      ),
    }
  },
}
