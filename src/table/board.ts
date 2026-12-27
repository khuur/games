import type { TableMove } from './rules/types'

/** What the board of a game played against each other gets to work with. */
export interface BoardProps {
  /** The game's view of the state, as its rules made it. */
  state: unknown
  /** The player's own seat, or -1 for people who watch. */
  you: number
  names: readonly string[]
  /** It is the player's turn, and their last move has arrived. */
  canMove: boolean
  /** The game has been decided. */
  over: boolean
  onMove: (move: TableMove) => void
}
