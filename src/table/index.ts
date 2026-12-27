import type { ComponentType } from 'react'
import { lazyComponent } from '../games/lazy'
import { RACE_PATH } from '../race/racePath'
import type { RoomGame } from '../race/roomGames'
import type { BoardProps } from './board'
import { DiceIcon, DotsIcon, FourIcon, PairsIcon, ReversiIcon, SeaIcon } from './icons'
import { boxesOf, type DotsState } from './rules/dotsAndBoxes'
import { TABLE_RULES } from './rules'
import type { DiceView } from './rules/liarsDice'
import { pairsOf, type PairsView } from './rules/pairs'
import { countOf, type ReversiState } from './rules/reversi'

/** A game that players in a room play against each other, on one board that the server keeps. */
export interface TableGame extends RoomGame {
  group: 'versus'
  /** The fewest and the most who can play; anyone else in the room watches. */
  players: readonly [number, number]
  /** What each player has so far, if the game counts anything. */
  scores?: (state: unknown, seats: number) => number[]
  Board: ComponentType<BoardProps>
}

export const isTableGame = (game: RoomGame): game is TableGame => game.group === 'versus'

type Helps = typeof import('./helps')

function lazyTable<B extends string>(loadBoard: () => Promise<Record<B, ComponentType<BoardProps>>>, board: B, help: keyof Helps) {
  const boardCode = lazyComponent(() => loadBoard().then((module): ComponentType<BoardProps> => module[board]))
  const helpCode = lazyComponent(() => import('./helps').then((module): ComponentType => module[help]))
  return {
    Board: boardCode.Component,
    Help: helpCode.Component,
    preload: () => Promise.all([boardCode.preload(), helpCode.preload()]),
  }
}

const seatsOf = (count: number) => Array.from({ length: count }, (_, seat) => seat)

/** What is the same for all of them. The rules on the server have the last word on who can play. */
const table = (id: string) => ({ id, path: RACE_PATH, group: 'versus' as const, players: TABLE_RULES[id].players })

/** Every game played against each other. Adding one means adding its rules in rules/ and listing it here. */
export const TABLE_GAMES: readonly TableGame[] = [
  {
    ...table('four-in-a-row'),
    title: 'Four in a Row',
    blurb: 'Drop discs, and line up four first',
    Icon: FourIcon,
    raceLevels: [
      { id: 'classic', name: 'Classic 7×6' },
      { id: 'large', name: 'Large 9×7' },
    ],
    ...lazyTable(() => import('./boards/FourBoard'), 'FourBoard', 'FourHelp'),
  },
  {
    ...table('reversi'),
    title: 'Reversi',
    blurb: 'Trap discs to turn them your colour',
    Icon: ReversiIcon,
    raceLevels: [
      { id: '8', name: 'Classic 8×8' },
      { id: '6', name: 'Quick 6×6' },
    ],
    scores: (state, seats) => seatsOf(seats).map((seat) => countOf((state as ReversiState).cells, seat)),
    ...lazyTable(() => import('./boards/ReversiBoard'), 'ReversiBoard', 'ReversiHelp'),
  },
  {
    ...table('sea-battle'),
    title: 'Sea Battle',
    blurb: 'Hide your ships and sink the others',
    Icon: SeaIcon,
    raceLevels: [
      { id: 'classic', name: 'Classic, 5 ships' },
      { id: 'quick', name: 'Quick, 4 ships' },
    ],
    ...lazyTable(() => import('./boards/SeaBoard'), 'SeaBoard', 'SeaHelp'),
  },
  {
    ...table('dots-and-boxes'),
    title: 'Dots and Boxes',
    blurb: 'Draw lines, and close the most boxes',
    Icon: DotsIcon,
    raceLevels: ['4', '5', '6'].map((id) => ({ id, name: `${id}×${id} boxes` })),
    scores: (state, seats) => seatsOf(seats).map((seat) => boxesOf((state as DotsState).boxes, seat)),
    ...lazyTable(() => import('./boards/DotsBoard'), 'DotsBoard', 'DotsHelp'),
  },
  {
    ...table('pairs'),
    title: 'Pairs',
    blurb: 'Remember the cards and find the pairs',
    Icon: PairsIcon,
    raceLevels: ['16', '24', '36'].map((id) => ({ id, name: `${id} cards` })),
    defaultLevel: '24',
    scores: (state, seats) => seatsOf(seats).map((seat) => pairsOf((state as PairsView).taken, seat)),
    ...lazyTable(() => import('./boards/PairsBoard'), 'PairsBoard', 'PairsHelp'),
  },
  {
    ...table('liars-dice'),
    title: 'Liar’s Dice',
    blurb: 'Bid, bluff, and catch the liars',
    Icon: DiceIcon,
    raceLevels: [
      { id: '3', name: '3 dice each' },
      { id: '5', name: '5 dice each' },
    ],
    defaultLevel: '5',
    scores: (state) => (state as DiceView).counts,
    ...lazyTable(() => import('./boards/DiceBoard'), 'DiceBoard', 'DiceHelp'),
  },
]
