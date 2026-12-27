import { Crown } from 'lucide-react'
import { useState } from 'react'
import type { BoardProps } from '../board'
import { checkersSteps, isKing, ownerOf, type CheckersState } from '../rules/checkers'
import { NOBODY } from '../rules/types'

const SIZE = 8

export function CheckersBoard({ state, you, names, canMove, onMove }: BoardProps) {
  const view = state as CheckersState
  const { cells, chain, last } = view
  const [picked, setPicked] = useState<number | null>(null)
  const steps = canMove ? checkersSteps(view) : []
  const movable = new Set(steps.map((step) => step.from))
  // With only one piece to move, there is nothing to pick.
  const selected = chain ?? (movable.size === 1 ? [...movable][0] : picked !== null && movable.has(picked) ? picked : null)
  const targets = new Set(steps.filter((step) => step.from === selected).map((step) => step.to))
  const places = Array.from({ length: SIZE * SIZE }, (_, i) => i)

  return (
    <div className="checkers-board">
      {/* Everyone sees their own side at the bottom. */}
      {(you === 1 ? places.toReversed() : places).map((cell) => {
        const piece = cells[cell]
        const row = Math.floor(cell / SIZE)
        const column = cell % SIZE
        if ((row + column) % 2 === 0) return <span key={cell} className="checkers-cell" />
        const isTarget = targets.has(cell)
        const place = `Row ${row + 1}, column ${column + 1}`
        const content = piece === NOBODY ? 'empty' : `${names[ownerOf(piece)]}${isKing(piece) ? ', king' : ''}`
        return (
          <button
            key={cell}
            type="button"
            className={[
              'checkers-cell is-dark',
              cell === selected && canMove && 'is-selected',
              isTarget && 'is-target',
              movable.has(cell) && 'is-movable',
              (cell === last?.from || cell === last?.to) && 'is-last',
            ]
              .filter(Boolean)
              .join(' ')}
            disabled={!isTarget && !movable.has(cell)}
            aria-label={`${place}: ${content}`}
            onClick={() => {
              if (isTarget && selected !== null) onMove([selected, cell])
              else setPicked(cell)
            }}
          >
            {piece !== NOBODY && (
              <span className="checkers-piece" data-seat={ownerOf(piece)}>
                {isKing(piece) && <Crown aria-hidden="true" />}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
