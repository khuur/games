import { Bomb, Flag, Heart, Shovel } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import type { BoardProps } from '../board'
import { FLAG, HIDDEN, MINE, MINE_LIVES, OPEN, type MinesView } from '../rules/minesTogether'
import { NOBODY } from '../rules/types'

export function Lives({ left, of }: { left: number; of: number }) {
  return (
    <span className="table-lives" role="img" aria-label={`${left} of ${of} lives left`}>
      {Array.from({ length: of }, (_, i) => (
        <Heart key={i} className={i < left ? 'is-left' : undefined} aria-hidden="true" />
      ))}
    </span>
  )
}

export function MinesBoard({ state, names, canMove, over, onMove }: BoardProps) {
  const { columns, rows, mines, cells, flags, hits, lives, last } = state as MinesView
  const [flagging, setFlagging] = useState(false)
  const marked = flags.filter((owner) => owner !== NOBODY).length + hits.length

  return (
    <div className="mines">
      <div className="board-head">
        <Lives left={lives} of={MINE_LIVES} />
        <span>
          <Flag aria-hidden="true" /> {marked} of {mines}
        </span>
        <div className="choice-group" role="group" aria-label="A tap">
          <button type="button" className="choice" aria-pressed={!flagging} onClick={() => setFlagging(false)}>
            <Shovel aria-hidden="true" /> Open
          </button>
          <button type="button" className="choice" aria-pressed={flagging} onClick={() => setFlagging(true)}>
            <Flag aria-hidden="true" /> Flag
          </button>
        </div>
      </div>
      <div className="mines-board" style={{ '--columns': columns, '--rows': rows } as CSSProperties}>
        {cells.map((shown, cell) => {
          const owner = flags[cell]
          const flagged = owner !== NOBODY
          const hidden = shown === HIDDEN
          const place = `Row ${Math.floor(cell / columns) + 1}, column ${(cell % columns) + 1}`
          const content = flagged ? `flag by ${names[owner]}` : hidden ? 'closed' : shown === MINE ? 'mine' : shown || 'empty'
          return (
            <button
              key={cell}
              type="button"
              className={[
                'mines-cell',
                !hidden && 'is-open',
                hits.includes(cell) && 'is-hit',
                last?.cell === cell && 'is-last',
              ]
                .filter(Boolean)
                .join(' ')}
              data-number={shown > 0 && shown < MINE ? shown : undefined}
              // Not disabled while a move is on its way: that would let a right-click through to the browser.
              aria-disabled={!canMove || undefined}
              aria-label={`${place}: ${content}`}
              onClick={() => {
                if (!canMove || (flagged && !flagging)) return
                // Numbers open around them, whatever a tap means elsewhere.
                onMove([flagging && hidden ? FLAG : OPEN, cell])
              }}
              onContextMenu={(event) => {
                event.preventDefault()
                if (canMove && hidden) onMove([FLAG, cell])
              }}
            >
              {flagged && !(over && shown === MINE) ? (
                <Flag data-seat={owner} aria-hidden="true" />
              ) : shown === MINE ? (
                <Bomb aria-hidden="true" />
              ) : (
                shown > 0 && shown
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
