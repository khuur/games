import type { CSSProperties } from 'react'
import type { BoardProps } from '../board'
import { flipsFor, type ReversiState } from '../rules/reversi'
import { NOBODY } from '../rules/types'

export function ReversiBoard({ state, you, names, canMove, onMove }: BoardProps) {
  const view = state as ReversiState
  const { size, cells, last } = view
  return (
    <div className="reversi-board" style={{ '--columns': size, '--rows': size } as CSSProperties}>
      {cells.map((owner, cell) => {
        const open = canMove && flipsFor(view, you, cell).length > 0
        const place = `Row ${Math.floor(cell / size) + 1}, column ${(cell % size) + 1}`
        return (
          <button
            key={cell}
            type="button"
            className={`reversi-cell${open ? ' is-open' : ''}${cell === last ? ' is-last' : ''}`}
            disabled={!open}
            aria-label={`${place}: ${owner === NOBODY ? 'empty' : names[owner]}`}
            onClick={() => onMove(cell)}
          >
            {owner !== NOBODY && <span className="reversi-disc" data-seat={owner} />}
          </button>
        )
      })}
    </div>
  )
}
