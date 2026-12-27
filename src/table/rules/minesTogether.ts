import {
  countMines,
  generateMines,
  isLevelId,
  LEVELS,
  neighbours,
  type LevelId,
} from '../../games/minesweeper/minesweeper.ts'
import { isIndex, NOBODY, type TableRules } from './types.ts'

export const MINE_LIVES = 3
/** The first number of a move says what to do with the cell in the second. */
export const OPEN = 0
export const FLAG = 1

/** What a cell shows besides the numbers 0 to 8. */
export const HIDDEN = -1
export const MINE = 9

interface MinesState {
  players: number
  level: LevelId
  mines: boolean[]
  open: boolean[]
  /** Who planted a flag on each cell, or NOBODY. */
  flags: number[]
  /** Mines that went off. */
  hits: number[]
  lives: number
  last: { seat: number; cell: number } | null
}

export interface MinesView {
  columns: number
  rows: number
  mines: number
  cells: number[]
  flags: number[]
  hits: number[]
  lives: number
  last: MinesState['last']
}

const levelOf = (state: MinesState) => LEVELS[state.level]
const everyone = (state: MinesState) => Array.from({ length: state.players }, (_, seat) => seat)

export const minesTogether: TableRules<MinesState, MinesView> = {
  players: [2, 4],
  team: true,
  levels: ['easy', 'medium', 'hard'],
  deal(players, id, random) {
    const level = isLevelId(id) ? id : 'easy'
    const { columns, rows } = LEVELS[level]
    const middle = Math.floor(rows / 2) * columns + Math.floor(columns / 2)
    const mines = generateMines(LEVELS[level], middle, random)
    const none = mines.map(() => false)
    const start: MinesState = {
      players,
      level,
      mines,
      open: none,
      flags: mines.map(() => NOBODY),
      hits: [],
      lives: MINE_LIVES,
      last: null,
    }
    return { ...openCells(start, [middle]), last: null }
  },
  // Nobody waits for anybody.
  turns: (state) => everyone(state),
  play(state, seat, move) {
    if (!Array.isArray(move) || move.length !== 2) return null
    const [action, cell] = move
    if (!isIndex(cell, state.mines.length)) return null
    const { open, flags, hits } = state
    if (action === FLAG) {
      if (open[cell] || hits.includes(cell)) return state
      return { ...state, flags: flags.with(cell, flags[cell] === NOBODY ? seat : NOBODY), last: { seat, cell } }
    }
    if (action !== OPEN) return null
    // Two may go for the same cell at once; whoever comes second changes nothing.
    if (flags[cell] !== NOBODY || hits.includes(cell)) return state
    const level = levelOf(state)
    if (!open[cell]) return { ...openCells(state, [cell]), last: { seat, cell } }
    // On a number with all its mines marked, this opens the rest around it.
    const around = neighbours(level)[cell]
    const marked = around.filter((other) => flags[other] !== NOBODY || hits.includes(other)).length
    if (marked !== countMines(level, state.mines)[cell]) return state
    const rest = around.filter((other) => !open[other] && flags[other] === NOBODY && !hits.includes(other))
    return rest.length ? { ...openCells(state, rest), last: { seat, cell } } : state
  },
  winners(state) {
    if (state.lives <= 0) return []
    return state.open.every((isOpen, cell) => isOpen || state.mines[cell]) ? everyone(state) : null
  },
  // The others go on.
  withdraw: (state) => state,
  view(state, _seat, over) {
    const { columns, rows, mines } = levelOf(state)
    const counts = countMines(levelOf(state), state.mines)
    return {
      columns,
      rows,
      mines,
      cells: state.mines.map((mine, cell) => {
        if (mine && (over || state.hits.includes(cell))) return MINE
        return state.open[cell] ? counts[cell] : HIDDEN
      }),
      flags: state.flags,
      hits: state.hits,
      lives: state.lives,
      last: state.last,
    }
  },
}

/** Opens cells, and everything around empty ones. Every mine among them costs a life and stays marked. */
function openCells(state: MinesState, cells: readonly number[]): MinesState {
  const level = levelOf(state)
  const counts = countMines(level, state.mines)
  const hits = cells.filter((cell) => state.mines[cell])
  const open = [...state.open]
  const queue = cells.filter((cell) => !state.mines[cell])
  for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
    if (open[cell]) continue
    open[cell] = true
    if (counts[cell] === 0) queue.push(...neighbours(level)[cell].filter((other) => !open[other]))
  }
  return {
    ...state,
    open,
    // Flags on cells that turned out to be safe are in the way.
    flags: state.flags.map((owner, cell) => (open[cell] ? NOBODY : owner)),
    hits: [...state.hits, ...hits],
    lives: Math.max(0, state.lives - hits.length),
  }
}
