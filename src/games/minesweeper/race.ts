import { checkedLevel, type RaceRules } from '../../race/rules'
import { createGame, minesReducer, type MinesState } from './gameState'
import { generateMines, isLevelId, LEVELS } from './minesweeper'

export const minesweeperRace: RaceRules<MinesState> = {
  // Boards are built around their first click, so a race opens the middle for everyone: the same
  // board from the same opening.
  deal: (level, random) => {
    const levelId = checkedLevel(level, isLevelId)
    const { rows, columns } = LEVELS[levelId]
    const middle = Math.floor(rows / 2) * columns + Math.floor(columns / 2)
    const mines = generateMines(LEVELS[levelId], middle, random)
    const opened = minesReducer(createGame(levelId), { type: 'start', cell: middle, mines })
    return { ...opened, status: 'ready' }
  },
  progress: ({ levelId, revealed, mines }) => {
    const { rows, columns, mines: mineCount } = LEVELS[levelId]
    return revealed.filter((open, cell) => open && !mines?.[cell]).length / (rows * columns - mineCount)
  },
  // Mines can be taken back, but not for free.
  slips: ({ takeBacks, status }) => takeBacks + (status === 'lost' ? 1 : 0),
}
