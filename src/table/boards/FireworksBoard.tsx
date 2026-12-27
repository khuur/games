import { Lightbulb, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { BoardProps } from '../board'
import {
  COLOUR_CLUE,
  COPIES,
  DISCARD,
  FUSES,
  MAX_CLUES,
  PLAY,
  RANK_CLUE,
  RANKS,
  scoreOf,
  type CardView,
  type FireworksAction,
  type FireworksView,
} from '../rules/fireworks'
import { Lives } from './MinesBoard'

/** Every colour has a sign as well, for those who can't tell the colours apart. */
const COLOUR_NAMES = ['red', 'yellow', 'green', 'blue', 'purple']
const SIGNS = ['♥', '★', '♣', '◆', '●']
const RANK_NUMBERS = Array.from({ length: RANKS }, (_, i) => i + 1)

const only = (mask: number) => (mask & (mask - 1) ? null : Math.log2(mask))
const inMask = (mask: number) => [0, 1, 2, 3, 4].filter((bit) => mask & (1 << bit))

/** What a card is known to be: seen by the others, or worked out from the clues. */
const colourOf = (card: CardView) => card.colour ?? only(card.colours)
const rankOf = (card: CardView) => card.rank ?? (only(card.ranks) === null ? null : only(card.ranks)! + 1)

function describe(card: CardView): string {
  const colour = colourOf(card)
  const rank = rankOf(card)
  if (colour !== null && rank !== null) return `${COLOUR_NAMES[colour]} ${rank}`
  if (colour !== null) return `${COLOUR_NAMES[colour]}, unknown number`
  return rank !== null ? `${rank}, unknown colour` : 'unknown card'
}

function CardFace({ card }: { card: CardView }) {
  const colour = colourOf(card)
  const rank = rankOf(card)
  return (
    <span className="firework-card" data-colour={colour ?? undefined}>
      <span className="firework-rank">{rank ?? '?'}</span>
      <span className="firework-sign">{colour === null ? '' : SIGNS[colour]}</span>
    </span>
  )
}

/** What the holder of a card can still imagine it to be. */
function Knowledge({ card }: { card: CardView }) {
  const colours = inMask(card.colours)
  const ranks = inMask(card.ranks)
  return (
    <span className="firework-known" aria-hidden="true">
      <span>
        {colours.length === 5
          ? '·'
          : colours.map((colour) => (
              <span key={colour} data-colour={colour}>
                {SIGNS[colour]}
              </span>
            ))}
      </span>
      <span>{ranks.length === 5 ? '·' : ranks.map((rank) => rank + 1).join('')}</span>
    </span>
  )
}

export function FireworksBoard({ state, you, names, canMove, over, onMove }: BoardProps) {
  const view = state as FireworksView
  const { hands, piles, discards, clues, fuses, deck, goal, last, turnsLeft } = view
  const [picked, setPicked] = useState<{ seat: number; id: number } | null>(null)
  const nameOf = (seat: number) => (seat === you ? 'You' : names[seat])

  const pickedCard = canMove && picked ? hands[picked.seat].find((card) => card.id === picked.id) : undefined
  const pointed = last?.kind === 'clue' ? last.cards : []
  const send = (move: number[]) => {
    setPicked(null)
    onMove(move)
  }
  // The other hands first, the player's own at the bottom, close to the buttons.
  const order = hands.map((_, i) => (Math.max(you, 0) + 1 + i) % hands.length)

  return (
    <div className="fireworks">
      <div className="board-head">
        <span aria-label={`${clues} of ${MAX_CLUES} clues left`}>
          <Lightbulb aria-hidden="true" /> {clues} of {MAX_CLUES}
        </span>
        <Lives left={fuses} of={FUSES} />
        <span>
          <strong>
            {scoreOf(piles)} of {goal}
          </strong>{' '}
          points
        </span>
      </div>

      <div className="firework-piles">
        {piles.map((height, colour) => (
          <span key={colour} className={`firework-card${height ? '' : ' is-empty'}`} data-colour={colour} role="img" aria-label={`${COLOUR_NAMES[colour]}: ${height}`}>
            <span className="firework-rank">{height || ''}</span>
            <span className="firework-sign">{SIGNS[colour]}</span>
          </span>
        ))}
      </div>

      <p className="board-advice" role="status">
        {last ? <LastAction last={last} nameOf={nameOf} /> : 'Give a clue, or play a card.'}
        {turnsLeft !== null && !over && ` ${turnsLeft} ${turnsLeft === 1 ? 'turn' : 'turns'} left!`}
      </p>

      {order.map((seat) => (
        <section key={seat} className={`firework-hand${seat === you ? ' is-own' : ''}`} aria-label={`${nameOf(seat)}, cards`}>
          <h2>{seat === you ? 'Your cards' : names[seat]}</h2>
          <div>
            {hands[seat].map((card) => (
              <button
                key={card.id}
                type="button"
                className={`firework-slot${pointed.includes(card.id) && last?.kind === 'clue' && last.to === seat ? ' is-pointed' : ''}`}
                disabled={!canMove || (seat !== you && clues === 0)}
                aria-pressed={picked?.id === card.id}
                aria-label={describe(card)}
                onClick={() => setPicked(picked?.id === card.id ? null : { seat, id: card.id })}
              >
                <CardFace card={card} />
                <Knowledge card={card} />
              </button>
            ))}
          </div>
        </section>
      ))}

      {canMove && (
        <div className="table-actions">
          {!pickedCard || !picked ? (
            <p className="board-advice">
              {clues > 0 ? 'Tap one of your cards to use it, or another’s to give a clue about it.' : 'No clues left: play or discard one of your cards.'}
            </p>
          ) : picked.seat === you ? (
            <>
              <button type="button" className="button button-primary" onClick={() => send([PLAY, hands[you].indexOf(pickedCard)])}>
                <Sparkles aria-hidden="true" />
                Play it
              </button>
              <button type="button" className="button" disabled={clues >= MAX_CLUES} onClick={() => send([DISCARD, hands[you].indexOf(pickedCard)])}>
                <Trash2 aria-hidden="true" />
                Discard
              </button>
            </>
          ) : (
            pickedCard.colour !== null &&
            pickedCard.rank !== null && (
              <>
                <button type="button" className="button" onClick={() => send([COLOUR_CLUE, picked.seat, pickedCard.colour!])}>
                  <span className="firework-chip" data-colour={pickedCard.colour}>
                    {SIGNS[pickedCard.colour]}
                  </span>
                  Point at all {COLOUR_NAMES[pickedCard.colour]}
                </button>
                <button type="button" className="button" onClick={() => send([RANK_CLUE, picked.seat, pickedCard.rank!])}>
                  Point at all {pickedCard.rank}s
                </button>
              </>
            )
          )}
        </div>
      )}

      <details className="firework-discards">
        <summary>
          {deck} {deck === 1 ? 'card' : 'cards'} left to draw, {discards.length} discarded
        </summary>
        <ul>
          {COLOUR_NAMES.map((name, colour) => (
            <li key={name}>
              <span className="firework-chip" data-colour={colour}>
                {SIGNS[colour]}
              </span>
              {RANK_NUMBERS.map((rank) => {
                const gone = discards.filter((card) => card.colour === colour && card.rank === rank).length
                return gone > 0 && <span key={rank}>{`${gone} of ${COPIES[rank - 1]} × ${rank}`}</span>
              })}
              {!discards.some((card) => card.colour === colour) && 'none'}
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

function LastAction({ last, nameOf }: { last: FireworksAction; nameOf: (seat: number) => string }) {
  const who = nameOf(last.seat)
  if (last.kind === 'clue') {
    const one = last.cards.length === 1
    const what = last.colour !== null ? COLOUR_NAMES[last.colour] : one ? `a ${last.rank}` : `${last.rank}s`
    const whom = nameOf(last.to)
    return `${who} told ${whom === 'You' ? 'you' : whom}: ${last.cards.length} ${one ? 'card is' : 'cards are'} ${what}.`
  }
  const card = `${COLOUR_NAMES[last.colour]} ${last.rank}`
  if (last.kind === 'discard') return `${who} discarded ${card}.`
  return last.fits ? `${who} played ${card}.` : `${who} played ${card}, which didn’t fit.`
}
