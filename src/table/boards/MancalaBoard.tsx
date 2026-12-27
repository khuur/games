import type { CSSProperties } from 'react'
import type { BoardProps } from '../board'
import { PITS, pitOf, storeOf, type MancalaState } from '../rules/mancala'

const PIT_NUMBERS = Array.from({ length: PITS }, (_, i) => i)
/** More seeds than this are only counted, not drawn. */
const MOST_DRAWN = 12

/** Seeds lie on a spiral, so that each new one finds a free spot. */
function Seeds({ count }: { count: number }) {
  return Array.from({ length: Math.min(count, MOST_DRAWN) }, (_, i) => {
    const angle = i * 2.4
    const distance = 10 * Math.sqrt(i + 0.4)
    const style = { left: `${50 + distance * Math.cos(angle)}%`, top: `${50 + distance * Math.sin(angle)}%`, '--hue': (i * 47) % 360 }
    return <span key={i} className="mancala-seed" style={style as CSSProperties} aria-hidden="true" />
  })
}

export function MancalaBoard({ state, you, names, canMove, over, onMove }: BoardProps) {
  const { cups, last } = state as MancalaState
  // Everyone sees their own pits at the bottom, sown from left to right.
  const near = you === 1 ? 1 : 0
  const far = 1 - near
  const nameOf = (seat: number) => (seat === you ? 'You' : names[seat])

  const pit = (seat: number, index: number) => {
    const count = cups[pitOf(seat, index)]
    return (
      <button
        key={`${seat}-${index}`}
        type="button"
        className={`mancala-pit${last?.seat === seat && last.pit === index ? ' is-last' : ''}`}
        disabled={!canMove || seat !== you || count === 0}
        aria-label={`${nameOf(seat)}, pit ${index + 1}: ${count}`}
        onClick={() => onMove(index)}
      >
        <Seeds count={count} />
        <span className="mancala-count">{count}</span>
      </button>
    )
  }
  const store = (seat: number) => (
    <div key={seat} className="mancala-store" data-seat={seat} aria-label={`${nameOf(seat)}, store: ${cups[storeOf(seat)]}`}>
      <Seeds count={cups[storeOf(seat)]} />
      <span className="mancala-count">{cups[storeOf(seat)]}</span>
    </div>
  )

  return (
    <div className="mancala">
      <p className="mancala-side">{nameOf(far)}</p>
      <div className="mancala-board">
        {store(far)}
        <div className="mancala-pits">
          {PIT_NUMBERS.toReversed().map((index) => pit(far, index))}
          {PIT_NUMBERS.map((index) => pit(near, index))}
        </div>
        {store(near)}
      </div>
      <p className="mancala-side">{nameOf(near)}</p>
      {!over && (
        <p className="board-advice" role="status">
          {last?.captured
            ? `${nameOf(last.seat)} captured ${last.captured}.`
            : last?.again
              ? `${nameOf(last.seat)} ended in the store and ${last.seat === you ? 'go' : 'goes'} again.`
              : canMove
                ? 'Pick one of your pits to sow.'
                : null}
        </p>
      )}
    </div>
  )
}
