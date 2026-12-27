import { useState, type CSSProperties } from 'react'
import type { BoardProps } from '../board'
import { menOf, morrisTargets, POINTS, takeable, type MorrisState } from '../rules/morris'
import { NOBODY } from '../rules/types'

/** Where a point lies on a grid of seven by seven. */
function placeOf(point: number): [x: number, y: number] {
  const ring = Math.floor(point / 8)
  const far = 6 - ring
  const xs = [ring, 3, far, far, far, 3, ring, ring]
  const ys = [ring, ring, ring, 3, far, far, far, 3]
  return [xs[point % 8], ys[point % 8]]
}

export function MorrisBoard({ state, you, names, canMove, over, onMove }: BoardProps) {
  const view = state as MorrisState
  const { points, hands, turn, taking, last } = view
  const [picked, setPicked] = useState<number | null>(null)

  const placing = hands[turn] > 0
  const movable = canMove && !taking && !placing ? points.flatMap((_, point) => (morrisTargets(view, point).length ? [point] : [])) : []
  const selected = picked !== null && movable.includes(picked) ? picked : null
  const targets = !canMove
    ? []
    : taking
      ? takeable(view)
      : placing
        ? points.flatMap((owner, point) => (owner === NOBODY ? [point] : []))
        : selected !== null
          ? morrisTargets(view, selected)
          : []

  const advice = !canMove
    ? null
    : taking
      ? 'A mill! Take one of the marked men.'
      : placing
        ? 'Place a man on any free point.'
        : selected === null
          ? 'Pick one of your men to move.'
          : 'Now pick where it goes.'

  return (
    <div className="morris">
      <div className="morris-hands">
        {[0, 1].map((seat) => (
          <span key={seat} data-seat={seat}>
            <span className="table-colour" aria-hidden="true" />
            {seat === you ? 'You' : names[seat]}: {hands[seat] > 0 ? `${hands[seat]} to place` : `${menOf(view, seat)} left`}
          </span>
        ))}
      </div>
      <div className="morris-board">
        <svg viewBox="0 0 7 7" aria-hidden="true">
          {[0, 1, 2].map((ring) => (
            <rect key={ring} x={ring + 0.5} y={ring + 0.5} width={6 - 2 * ring} height={6 - 2 * ring} />
          ))}
          <path d="M3.5 .5v2M3.5 4.5v2M.5 3.5h2M4.5 3.5h2" />
        </svg>
        {Array.from({ length: POINTS }, (_, point) => {
          const owner = points[point]
          const [x, y] = placeOf(point)
          const isTarget = targets.includes(point)
          return (
            <button
              key={point}
              type="button"
              className={[
                'morris-point',
                isTarget && (taking ? 'is-takeable' : 'is-target'),
                point === selected && 'is-selected',
                point === last && 'is-last',
                movable.includes(point) && 'is-movable',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ '--x': x, '--y': y } as CSSProperties}
              disabled={!isTarget && !movable.includes(point)}
              aria-label={`Point ${String.fromCharCode(65 + x)}${7 - y}: ${owner === NOBODY ? 'empty' : names[owner]}`}
              onClick={() => {
                if (!isTarget) setPicked(point)
                else if (taking || placing) onMove(point)
                else if (selected !== null) onMove([selected, point])
              }}
            >
              {owner !== NOBODY && <span className="morris-man" data-seat={owner} />}
            </button>
          )
        })}
      </div>
      {!over && (
        <p className="board-advice" role="status">
          {advice}
        </p>
      )}
    </div>
  )
}
