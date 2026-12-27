import type { ComponentType } from 'react'
import { lazyComponent } from '../games/lazy'
import { RACE_PATH } from '../race/racePath'
import type { RoomGame } from '../race/roomGames'
import type { BoardProps } from './board'
import {
  CheckersIcon,
  DiceIcon,
  DotsIcon,
  FireworksIcon,
  FourIcon,
  MancalaIcon,
  MinesTogetherIcon,
  MorrisIcon,
  PairsIcon,
  ReversiIcon,
  SeaIcon,
  SudokuTogetherIcon,
} from './icons'
import { piecesOf, type CheckersState } from './rules/checkers'
import { boxesOf, type DotsState } from './rules/dotsAndBoxes'
import { TABLE_RULES } from './rules'
import type { DiceView } from './rules/liarsDice'
import { storeOf, type MancalaState } from './rules/mancala'
import { menOf, type MorrisState } from './rules/morris'
import { pairsOf, type PairsView } from './rules/pairs'
import { countOf, type ReversiState } from './rules/reversi'
import { digitsBy, type SudokuView } from './rules/sudokuTogether'

/** A game that players in a room play on one board that the server keeps, as opponents or as a team. */
export interface TableGame extends RoomGame {
  group: 'versus' | 'together'
  /** The fewest and the most who can play; anyone else in the room watches. */
  players: readonly [number, number]
  /** What each player has so far, if the game counts anything. */
  scores?: (state: unknown, seats: number) => number[]
  Board: ComponentType<BoardProps>
}

export const isTableGame = (game: RoomGame): game is TableGame => game.group === 'versus' || game.group === 'together'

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
const table = (id: string) => ({ id, path: RACE_PATH, group: TABLE_RULES[id].team ? ('together' as const) : ('versus' as const), players: TABLE_RULES[id].players })

/** Every game played on one board. Adding one means adding its rules in rules/ and listing it here. */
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
    ...table('checkers'),
    title: 'Checkers',
    blurb: 'Jump over the other pieces to capture them',
    Icon: CheckersIcon,
    raceLevels: [
      { id: 'classic', name: 'Classic' },
      { id: 'flying', name: 'Flying kings' },
    ],
    scores: (state, seats) => seatsOf(seats).map((seat) => piecesOf((state as CheckersState).cells, seat)),
    ...lazyTable(() => import('./boards/CheckersBoard'), 'CheckersBoard', 'CheckersHelp'),
  },
  {
    ...table('morris'),
    title: 'Nine Men’s Morris',
    blurb: 'Close mills to take the other’s men',
    Icon: MorrisIcon,
    raceLevels: [
      { id: 'flying', name: 'With flying' },
      { id: 'walking', name: 'Without flying' },
    ],
    scores: (state, seats) => seatsOf(seats).map((seat) => menOf(state as MorrisState, seat)),
    ...lazyTable(() => import('./boards/MorrisBoard'), 'MorrisBoard', 'MorrisHelp'),
  },
  {
    ...table('mancala'),
    title: 'Mancala',
    blurb: 'Sow seeds, and fill your store',
    Icon: MancalaIcon,
    raceLevels: [
      { id: '4', name: '4 seeds per pit' },
      { id: '3', name: '3 seeds per pit' },
    ],
    scores: (state, seats) => seatsOf(seats).map((seat) => (state as MancalaState).cups[storeOf(seat)]),
    ...lazyTable(() => import('./boards/MancalaBoard'), 'MancalaBoard', 'MancalaHelp'),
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
  {
    ...table('mines-together'),
    title: 'Mines Together',
    blurb: 'Clear one minefield side by side',
    Icon: MinesTogetherIcon,
    raceLevels: ['Easy', 'Medium', 'Hard'].map((name) => ({ id: name.toLowerCase(), name })),
    ...lazyTable(() => import('./boards/MinesBoard'), 'MinesBoard', 'MinesTogetherHelp'),
  },
  {
    ...table('sudoku-together'),
    title: 'Sudoku Together',
    blurb: 'Fill one grid at the same time',
    Icon: SudokuTogetherIcon,
    raceLevels: ['Easy', 'Medium', 'Hard'].map((name) => ({ id: name.toLowerCase(), name })),
    scores: (state, seats) => seatsOf(seats).map((seat) => digitsBy((state as SudokuView).by, seat)),
    ...lazyTable(() => import('./boards/SudokuBoard'), 'SudokuBoard', 'SudokuTogetherHelp'),
  },
  {
    ...table('fireworks'),
    title: 'Fireworks',
    blurb: 'Give clues about cards only you can see',
    Icon: FireworksIcon,
    raceLevels: ['15', '20', '25'].map((id) => ({ id, name: `${id} points` })),
    ...lazyTable(() => import('./boards/FireworksBoard'), 'FireworksBoard', 'FireworksHelp'),
  },
]
