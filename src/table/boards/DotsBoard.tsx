import type { CSSProperties } from 'react'
import type { BoardProps } from '../board'
import { horizontal, vertical, type DotsState } from '../rules/dotsAndBoxes'
import { NOBODY } from '../rules/types'

/** Dots, lines and boxes on one grid, in which every other row and column is thin. */
export function DotsBoard({ state, names, canMove, onMove }: BoardProps) {
  const { size, lines, boxes, last } = state as DotsState
  const tracks = 2 * size + 1

  return (
    <div className="dots-board" style={{ '--boxes': size } as CSSProperties}>
      {Array.from({ length: tracks * tracks }, (_, i) => {
        const row = Math.floor(i / tracks)
        const column = i % tracks
        const r = row >> 1
        const c = column >> 1
        if (row % 2 === 0 && column % 2 === 0) return <span key={i} className="dots-dot" />
        if (row % 2 === 1 && column % 2 === 1) {
          const owner = boxes[r * size + c]
          return (
            <span key={i} className="dots-box" data-seat={owner === NOBODY ? undefined : owner}>
              {owner !== NOBODY && [...names[owner]][0]}
            </span>
          )
        }
        const across = row % 2 === 0
        const line = across ? horizontal(size, r, c) : vertical(size, r, c)
        const owner = lines[line]
        const drawn = owner !== NOBODY
        return (
          <button
            key={i}
            type="button"
            className={`dots-line ${across ? 'is-across' : 'is-down'}${drawn ? ' is-drawn' : ''}${line === last ? ' is-last' : ''}`}
            data-seat={drawn ? owner : undefined}
            disabled={!canMove || drawn}
            aria-label={`${across ? 'Line above' : 'Line left of'} row ${r + 1}, column ${c + 1}${drawn ? `: ${names[owner]}` : ''}`}
            onClick={() => onMove(line)}
          />
        )
      })}
    </div>
  )
}
