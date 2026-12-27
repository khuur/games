import type { ComponentType } from 'react'
import { BridgesIcon } from './bridges/BridgesIcon'
import { CalcudokuIcon } from './calcudoku/CalcudokuIcon'
import { CodeBreakerIcon } from './code-breaker/CodeBreakerIcon'
import { FifteenIcon } from './fifteen/FifteenIcon'
import { HanoiIcon } from './hanoi/HanoiIcon'
import { lazyComponent } from './lazy'
import { LightsOutIcon } from './lights-out/LightsOutIcon'
import { MinesweeperIcon } from './minesweeper/MinesweeperIcon'
import { NonogramIcon } from './nonogram/NonogramIcon'
import { PegIcon } from './peg-solitaire/PegIcon'
import { QueensIcon } from './queens/QueensIcon'
import { SkyscrapersIcon } from './skyscrapers/SkyscrapersIcon'
import { SlitherlinkIcon } from './slitherlink/SlitherlinkIcon'
import { StarBattleIcon } from './star-battle/StarBattleIcon'
import { SudokuIcon } from './sudoku/SudokuIcon'
import { TakuzuIcon } from './takuzu/TakuzuIcon'
import { WaterSortIcon } from './water-sort/WaterSortIcon'

export interface GameProps {
  /** True while the site covers the game, for example with the help dialog. */
  paused: boolean
}

export interface RaceLevel {
  id: string
  name: string
}

export interface GameInfo {
  id: string
  /** The game's address on the site. */
  path: string
  title: string
  /** Used where space is tight, such as the tabs on narrow phones. */
  shortTitle: string
  /** One line about the game, for the list of all games. */
  blurb: string
  /** Puzzles of moves (reach a goal) or of pure logic (deduce the one answer). */
  group: 'moves' | 'logic'
  Icon: ComponentType
  /** The levels a race can be held on, easiest first. Each game's race.ts deals them. */
  raceLevels: readonly RaceLevel[]
  /** What a race changes about this game, for its rules in the lobby. */
  raceNote?: string
  /** The game itself. Its code loads the first time it is needed. */
  Game: ComponentType<GameProps>
  /** Contents of the "How to play" dialog, loaded the same way. */
  Help: ComponentType
  /** Starts loading the game's code ahead of time, so opening it later is instant. */
  preload: () => Promise<unknown>
}

/**
 * A game kept out of the first download: its component and help arrive as separate chunks when
 * first shown (or preloaded), which keeps the site quick to open however many games it has.
 */
function lazyGame<G extends string, H extends string>(
  loadGame: () => Promise<Record<G, ComponentType<GameProps>>>,
  game: G,
  loadHelp: () => Promise<Record<H, ComponentType>>,
  help: H,
): Pick<GameInfo, 'Game' | 'Help' | 'preload'> {
  const gameCode = lazyComponent(() => loadGame().then((module): ComponentType<GameProps> => module[game]))
  const helpCode = lazyComponent(() => loadHelp().then((module): ComponentType => module[help]))
  return {
    Game: gameCode.Component,
    Help: helpCode.Component,
    preload: () => Promise.all([gameCode.preload(), helpCode.preload()]),
  }
}

const GRADES: readonly RaceLevel[] = [
  { id: 'easy', name: 'Easy' },
  { id: 'medium', name: 'Medium' },
  { id: 'hard', name: 'Hard' },
]

/** Levels that are numbers: a size, a count of disks or colours. */
const numbered = (from: number, to: number, name: (n: number) => string): readonly RaceLevel[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ id: String(from + i), name: name(from + i) }))

const squares = (from: number, to: number) => numbered(from, to, (n) => `${n}×${n}`)

/** Every game on the site, in tab order. Adding a game means adding it here. */
export const GAMES: readonly GameInfo[] = [
  {
    id: 'hanoi',
    path: '/hanoi',
    title: 'Tower of Hanoi',
    shortTitle: 'Hanoi',
    blurb: 'Move the tower, one disk at a time',
    group: 'moves',
    Icon: HanoiIcon,
    raceLevels: numbered(3, 7, (n) => `${n} disks`),
    ...lazyGame(() => import('./hanoi/HanoiGame'), 'HanoiGame', () => import('./hanoi/HanoiHelp'), 'HanoiHelp'),
  },
  {
    id: 'lights-out',
    path: '/lights-out',
    title: 'Lights Out',
    shortTitle: 'Lights Out',
    blurb: 'Switch every light off',
    group: 'moves',
    Icon: LightsOutIcon,
    raceLevels: squares(3, 7),
    ...lazyGame(() => import('./lights-out/LightsOutGame'), 'LightsOutGame', () => import('./lights-out/LightsOutHelp'), 'LightsOutHelp'),
  },
  {
    id: 'fifteen',
    path: '/15-puzzle',
    title: '15 Puzzle',
    shortTitle: '15 Puzzle',
    blurb: 'Slide the tiles back into order',
    group: 'moves',
    Icon: FifteenIcon,
    raceLevels: squares(3, 5),
    ...lazyGame(() => import('./fifteen/FifteenGame'), 'FifteenGame', () => import('./fifteen/FifteenHelp'), 'FifteenHelp'),
  },
  {
    id: 'peg-solitaire',
    path: '/peg-solitaire',
    title: 'Peg Solitaire',
    shortTitle: 'Solitaire',
    blurb: 'Jump pegs until only one is left',
    group: 'moves',
    Icon: PegIcon,
    raceLevels: [
      { id: 'triangle', name: 'Triangle' },
      { id: 'english', name: 'English' },
    ],
    ...lazyGame(() => import('./peg-solitaire/PegSolitaireGame'), 'PegSolitaireGame', () => import('./peg-solitaire/PegHelp'), 'PegHelp'),
  },
  {
    id: 'water-sort',
    path: '/water-sort',
    title: 'Water Sort',
    shortTitle: 'Water Sort',
    blurb: 'Pour until each tube holds one colour',
    group: 'moves',
    Icon: WaterSortIcon,
    raceLevels: numbered(3, 9, (n) => `${n} colours`),
    ...lazyGame(() => import('./water-sort/WaterSortGame'), 'WaterSortGame', () => import('./water-sort/WaterSortHelp'), 'WaterSortHelp'),
  },
  {
    id: 'code-breaker',
    path: '/code-breaker',
    title: 'Code Breaker',
    shortTitle: 'Codebreaker',
    blurb: 'Crack the hidden colour code',
    group: 'moves',
    Icon: CodeBreakerIcon,
    raceLevels: [
      { id: 'easy', name: 'Easy' },
      { id: 'classic', name: 'Classic' },
      { id: 'hard', name: 'Hard' },
    ],
    raceNote: 'Run out of guesses and you are out of the race.',
    ...lazyGame(() => import('./code-breaker/CodeBreakerGame'), 'CodeBreakerGame', () => import('./code-breaker/CodeBreakerHelp'), 'CodeBreakerHelp'),
  },
  {
    id: 'minesweeper',
    path: '/minesweeper',
    title: 'Minesweeper',
    shortTitle: 'Mines',
    blurb: 'Clear the field without a single guess',
    group: 'logic',
    Icon: MinesweeperIcon,
    raceLevels: GRADES,
    raceNote: 'Opening a mine freezes your board for 5 seconds. Then take it back and carry on.',
    ...lazyGame(() => import('./minesweeper/MinesweeperGame'), 'MinesweeperGame', () => import('./minesweeper/MinesweeperHelp'), 'MinesweeperHelp'),
  },
  {
    id: 'sudoku',
    path: '/sudoku',
    title: 'Sudoku',
    shortTitle: 'Sudoku',
    blurb: 'Every row, column and box, 1 to 9',
    group: 'logic',
    Icon: SudokuIcon,
    raceLevels: GRADES,
    raceNote: 'A wrong digit freezes your board for 5 seconds.',
    ...lazyGame(() => import('./sudoku/SudokuGame'), 'SudokuGame', () => import('./sudoku/SudokuHelp'), 'SudokuHelp'),
  },
  {
    id: 'nonogram',
    path: '/nonogram',
    title: 'Nonogram',
    shortTitle: 'Nonogram',
    blurb: 'Reveal the picture from the numbers',
    group: 'logic',
    Icon: NonogramIcon,
    raceLevels: GRADES,
    raceNote: 'Filling a wrong cell freezes your board for 5 seconds.',
    ...lazyGame(() => import('./nonogram/NonogramGame'), 'NonogramGame', () => import('./nonogram/NonogramHelp'), 'NonogramHelp'),
  },
  {
    id: 'queens',
    path: '/queens',
    title: 'Queens',
    shortTitle: 'Queens',
    blurb: 'One queen per row, column and region',
    group: 'logic',
    Icon: QueensIcon,
    raceLevels: GRADES,
    raceNote: 'A misplaced queen freezes your board for 5 seconds.',
    ...lazyGame(() => import('./queens/QueensGame'), 'QueensGame', () => import('./queens/QueensHelp'), 'QueensHelp'),
  },
  {
    id: 'bridges',
    path: '/bridges',
    title: 'Bridges',
    shortTitle: 'Bridges',
    blurb: 'Join every island with bridges',
    group: 'logic',
    Icon: BridgesIcon,
    raceLevels: GRADES,
    ...lazyGame(() => import('./bridges/BridgesGame'), 'BridgesGame', () => import('./bridges/BridgesHelp'), 'BridgesHelp'),
  },
  {
    id: 'takuzu',
    path: '/takuzu',
    title: 'Takuzu',
    shortTitle: 'Takuzu',
    blurb: 'Suns and moons, perfectly balanced',
    group: 'logic',
    Icon: TakuzuIcon,
    raceLevels: GRADES,
    ...lazyGame(() => import('./takuzu/TakuzuGame'), 'TakuzuGame', () => import('./takuzu/TakuzuHelp'), 'TakuzuHelp'),
  },
  {
    id: 'skyscrapers',
    path: '/skyscrapers',
    title: 'Skyscrapers',
    shortTitle: 'Skyscrapers',
    blurb: 'Place towers by what can be seen',
    group: 'logic',
    Icon: SkyscrapersIcon,
    raceLevels: GRADES,
    raceNote: 'A wrong height freezes your board for 5 seconds.',
    ...lazyGame(
      () => import('./skyscrapers/SkyscrapersGame'),
      'SkyscrapersGame',
      () => import('./skyscrapers/SkyscrapersHelp'),
      'SkyscrapersHelp',
    ),
  },
  {
    id: 'calcudoku',
    path: '/calcudoku',
    title: 'Calcudoku',
    shortTitle: 'Calcudoku',
    blurb: 'Sums and products in every cage',
    group: 'logic',
    Icon: CalcudokuIcon,
    raceLevels: GRADES,
    raceNote: 'A wrong digit freezes your board for 5 seconds.',
    ...lazyGame(() => import('./calcudoku/CalcudokuGame'), 'CalcudokuGame', () => import('./calcudoku/CalcudokuHelp'), 'CalcudokuHelp'),
  },
  {
    id: 'star-battle',
    path: '/star-battle',
    title: 'Star Battle',
    shortTitle: 'Star Battle',
    blurb: 'Two stars in every row, column and region',
    group: 'logic',
    Icon: StarBattleIcon,
    raceLevels: GRADES,
    raceNote: 'A misplaced star freezes your board for 5 seconds.',
    ...lazyGame(
      () => import('./star-battle/StarBattleGame'),
      'StarBattleGame',
      () => import('./star-battle/StarBattleHelp'),
      'StarBattleHelp',
    ),
  },
  {
    id: 'slitherlink',
    path: '/slitherlink',
    title: 'Slitherlink',
    shortTitle: 'Slitherlink',
    blurb: 'Draw one loop around the numbers',
    group: 'logic',
    Icon: SlitherlinkIcon,
    raceLevels: GRADES,
    ...lazyGame(
      () => import('./slitherlink/SlitherlinkGame'),
      'SlitherlinkGame',
      () => import('./slitherlink/SlitherlinkHelp'),
      'SlitherlinkHelp',
    ),
  },
]
