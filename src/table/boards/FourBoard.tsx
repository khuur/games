import type { CSSProperties } from 'react'
import type { BoardProps } from '../board'
import { landingCell, type FourState } from '../rules/fourInARow'
import { NOBODY } from '../rules/types'

/** Columns to drop discs into. The whole column is the button, so nobody has to aim. */
export function FourBoard({ state, you, names, canMove, onMove }: BoardProps) {
  const view = state as FourState
  const { columns, rows, cells, last, line } = view
  return (
    <div className="four-board" style={{ '--columns': columns, '--rows': rows } as CSSProperties}>
      {Array.from({ length: columns }, (_, column) => {
        const target = landingCell(view, column)
        const discs = Array.from({ length: rows }, (_, row) => cells[row * columns + column])
        const top = discs.find((owner) => owner !== NOBODY)
        const filled = discs.filter((owner) => owner !== NOBODY).length
        return (
          <button
            key={column}
            type="button"
            className="four-column"
            disabled={!canMove || target === null}
            aria-label={`Column ${column + 1}, ${filled} of ${rows}${top === undefined ? '' : `, ${names[top]} on top`}`}
            onClick={() => onMove(column)}
          >
            {discs.map((owner, row) => {
              const cell = row * columns + column
              return (
                <span key={row} className="four-hole">
                  {owner !== NOBODY && (
                    <span
                      className={`four-disc${cell === last ? ' is-last' : ''}${line?.includes(cell) ? ' is-winning' : ''}`}
                      data-seat={owner}
                      style={{ '--drop': row + 1 } as CSSProperties}
                    />
                  )}
                  {cell === target && canMove && <span className="four-ghost" data-seat={you} />}
                </span>
              )
            })}
          </button>
        )
      })}
    </div>
  )
}
