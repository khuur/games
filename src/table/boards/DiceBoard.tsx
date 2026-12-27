import { Megaphone, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import type { BoardProps } from '../board'
import { bidMove, isHigher, LIAR, type Bid, type DiceView, type Showdown } from '../rules/liarsDice'

const FACES = [1, 2, 3, 4, 5, 6]

/** Which of the nine places on a die have a pip. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

function Die({ face, lit = false }: { face: number; lit?: boolean }) {
  return (
    <svg className={`die${lit ? ' is-lit' : ''}`} viewBox="0 0 36 36" role="img" aria-label={String(face)}>
      <rect x="1" y="1" width="34" height="34" rx="8" />
      {PIPS[face].map((place) => (
        <circle key={place} cx={9 + (place % 3) * 9} cy={9 + Math.floor(place / 3) * 9} r="3.2" />
      ))}
    </svg>
  )
}

export function DiceBoard({ state, you, names, canMove, over, onMove }: BoardProps) {
  const { own, counts, bid, turn, showdown } = state as DiceView
  const total = counts.reduce((sum, count) => sum + count, 0)
  return (
    <div className="dice-board">
      {/* Right after a call everyone wants to know how it went; later it is only a reminder. */}
      {showdown && <ShowdownReport showdown={showdown} names={names} you={you} open={bid === null} />}
      {!over && (
        <>
          <section className="dice-bid" aria-label="Bid">
            {bid ? (
              <>
                <p>{bid.seat === you ? 'You say there are at least' : `${names[bid.seat]} says there are at least`}</p>
                <BidFigure bid={bid} />
              </>
            ) : (
              <p>{turn === you ? 'You open the bidding.' : `${names[turn]} opens the bidding.`}</p>
            )}
            <p className="dice-total">{total} dice are in play.</p>
          </section>
          {you >= 0 && own.length > 0 && (
            <section className="dice-own" aria-label="Your dice">
              <h2>Your dice</h2>
              <div className="dice-row">
                {own.map((face, i) => (
                  <Die key={i} face={face} lit={bid?.face === face} />
                ))}
              </div>
            </section>
          )}
          {/* Starts over from each new bid. */}
          {canMove && <BidForm key={bid ? `${bid.count}-${bid.face}` : 'open'} bid={bid} total={total} onMove={onMove} />}
        </>
      )}
    </div>
  )
}

function BidFigure({ bid }: { bid: Pick<Bid, 'count' | 'face'> }) {
  return (
    <p className="dice-figure">
      {bid.count} × <Die face={bid.face} />
    </p>
  )
}

function BidForm({ bid, total, onMove }: { bid: Bid | null; total: number; onMove: BoardProps['onMove'] }) {
  // The smallest step up from the last bid.
  const [count, setCount] = useState(!bid ? 1 : bid.face < 6 ? bid.count : Math.min(total, bid.count + 1))
  const [face, setFace] = useState(!bid ? 2 : bid.face < 6 ? bid.face + 1 : 1)
  const lowest = bid ? (bid.face < 6 ? bid.count : bid.count + 1) : 1
  const allowed = count <= total && isHigher(count, face, bid)
  return (
    <section className="dice-form" aria-label="Your turn">
      {lowest <= total && (
        <>
          <div className="dice-count">
            <button type="button" className="icon-button" aria-label="Fewer" disabled={count <= lowest} onClick={() => setCount(count - 1)}>
              <Minus aria-hidden="true" />
            </button>
            <output>{count} ×</output>
            <button type="button" className="icon-button" aria-label="More" disabled={count >= total} onClick={() => setCount(count + 1)}>
              <Plus aria-hidden="true" />
            </button>
          </div>
          <div className="dice-faces" role="group" aria-label="Face">
            {FACES.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={String(option)}
                aria-pressed={option === face}
                disabled={!isHigher(count, option, bid)}
                onClick={() => setFace(option)}
              >
                <Die face={option} />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="table-actions">
        {bid && (
          <button type="button" className="button button-danger" onClick={() => onMove(LIAR)}>
            <Megaphone aria-hidden="true" />
            Liar!
          </button>
        )}
        {lowest <= total && (
          <button type="button" className="button button-primary" disabled={!allowed} onClick={() => onMove(bidMove(count, face))}>
            Bid
          </button>
        )}
      </div>
    </section>
  )
}

function ShowdownReport({ showdown, names, you, open }: { showdown: Showdown; names: readonly string[]; you: number; open: boolean }) {
  const { bid, caller, dice, count, loser } = showdown
  const nameOf = (seat: number) => (seat === you ? 'you' : names[seat])
  const start = (text: string) => text[0].toUpperCase() + text.slice(1)
  return (
    <details className="dice-showdown" open={open}>
      <summary>
        {start(nameOf(caller))} called {nameOf(bid.seat)} a liar. There {count === 1 ? 'was' : 'were'} {count} ×{' '}
        <Die face={bid.face} /> for a bid of {bid.count}: {nameOf(loser)} {loser === you ? 'lose' : 'loses'} a die.
      </summary>
      <ul>
        {dice.map(
          (own, seat) =>
            own.length > 0 && (
              <li key={seat}>
                <span className="race-player-name">{seat === you ? 'You' : names[seat]}</span>
                <span className="dice-row">
                  {own.map((face, i) => (
                    <Die key={i} face={face} lit={face === bid.face} />
                  ))}
                </span>
              </li>
            ),
        )}
      </ul>
    </details>
  )
}
