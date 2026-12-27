import { Trophy } from 'lucide-react'
import { Suspense, useEffect, useEffectEvent, useId, useState } from 'react'
import { Confetti } from '../components/Confetti'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Dialog, DialogCloseButton } from '../components/Dialog'
import { LoadError } from '../components/LoadError'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { sound } from '../lib/sound'
import { AfterGame } from '../race/AfterGame'
import type { MatchView, RoomView } from '../race/protocol'
import { roomClient } from '../race/roomClient'
import type { TableGame } from './index'
import type { TableMove } from './rules/types'
import './table.css'

/** Leaves the last move a moment on the board before the results. */
const RESULTS_DELAY_MS = 1800

interface TableMatchProps {
  room: RoomView
  match: MatchView
  game: TableGame
  offline: boolean
  error: string | null
}

type Asking = 'give-up' | 'end' | 'leave'

const TEAM_GIVE_UP = { title: 'Leave this game?', message: 'The others may have to go on without you.', confirm: 'Give up' }

const QUESTIONS: Record<Asking, { title: string; message: string; confirm: string }> = {
  'give-up': { title: 'Give up this game?', message: 'The others win, or play on without you.', confirm: 'Give up' },
  end: { title: 'End this game?', message: 'Everyone goes back to the lobby, and nobody wins.', confirm: 'End game' },
  leave: { title: 'Leave the room?', message: 'You can come back with the code.', confirm: 'Leave' },
}

/** A game against each other: who is playing and whose turn it is, the board, and the results. */
export function TableMatch({ room, match, game, offline, error }: TableMatchProps) {
  const [moving, setMoving] = useState(false)
  const [asking, setAsking] = useState<Asking | null>(null)
  const [showResults, setShowResults] = useState(false)
  const [confettiBurst, setConfettiBurst] = useState(0)
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

  const { seats, you, turns, winners, state } = match
  const names = seats.map((seat) => seat.name)
  const over = winners !== null
  const myTurn = turns.includes(you)
  const playing = you >= 0 && !seats[you].out && !over
  const isHost = room.you === room.hostId
  const team = game.group === 'together'
  const iWon = isWin(winners, you, team)
  /** Everyone may move at any time, so there are no turns to speak of. */
  const free = team && turns.length > 1
  const scores = game.scores?.(state, seats.length)

  const greetTurn = useEffectEvent(() => sound.lift())
  useEffect(() => {
    if (myTurn && !free) greetTurn()
  }, [myTurn, free])

  const finish = useEffectEvent(() => {
    if (iWon) {
      sound.win()
      if (!reducedMotion) setConfettiBurst((burst) => burst + 1)
    } else if (you >= 0 && !winners?.includes(you)) {
      sound.lose()
    }
  })
  useEffect(() => {
    if (!over) return
    const fanfare = setTimeout(() => finish(), 400)
    const results = setTimeout(() => setShowResults(true), RESULTS_DELAY_MS)
    return () => {
      clearTimeout(fanfare)
      clearTimeout(results)
    }
  }, [over])

  const makeMove = async (move: TableMove) => {
    // Where nobody waits for anybody, quick moves line up behind each other.
    if (moving && !free) return
    setMoving(true)
    sound.digit(4, false)
    await roomClient.move(move)
    setMoving(false)
  }

  const confirm = () => {
    if (asking === 'give-up') void roomClient.resign(match.number)
    else if (asking === 'end') void roomClient.backToLobby()
    else roomClient.leave()
    setAsking(null)
  }

  const turnNames = turns.map((seat) => names[seat]).join(' and ')
  const news = (() => {
    if (offline) return 'Connection lost. Reconnecting…'
    if (error) return error
    if (winners) return resultText(winners, names, you, team)
    if (free) return you >= 0 && !seats[you].out ? 'Everyone plays at once. Go!' : 'Everyone plays at once.'
    if (myTurn) return 'Your turn!'
    if (you >= 0 && seats[you].out) return `You are out. ${turnNames} to play.`
    return turns.length > 1 ? `Waiting for ${turnNames}.` : `${turnNames}’s turn.`
  })()
  const mood = offline || error ? 'is-error' : iWon || (myTurn && !over && !free) ? 'is-success' : undefined

  const question = asking && (asking === 'give-up' && team ? TEAM_GIVE_UP : QUESTIONS[asking])

  return (
    <>
      <section className="race-bar" aria-label="Game">
        <ul className="table-seats">
          {seats.map((seat, i) => {
            const player = room.players.find((other) => other.id === seat.id)
            return (
              <li key={seat.id} className={`${turns.includes(i) && !free ? 'is-turn' : ''}${seat.out ? ' is-out' : ''}`} data-game={game.id}>
                <span className="table-colour" data-seat={i} aria-hidden="true" />
                <span className="race-player-name">{i === you ? 'You' : seat.name}</span>
                {winners?.includes(i) && winners.length === 1 && <Trophy className="table-won" aria-label="Winner" />}
                {seat.out ? (
                  <span className="race-tag">Out</span>
                ) : (
                  player?.away && !over && <span className="race-tag">Away</span>
                )}
                {scores && <span className="table-score">{scores[i]}</span>}
              </li>
            )
          })}
        </ul>
        <div className="race-news">
          <p role="status" className={mood}>
            {news}
          </p>
          <div className="race-actions">
            {over ? (
              <button type="button" className="button button-primary" onClick={() => setShowResults(true)}>
                Results
              </button>
            ) : (
              <>
                {playing ? (
                  <button type="button" className="button" onClick={() => setAsking('give-up')}>
                    Give up
                  </button>
                ) : (
                  <button type="button" className="button" onClick={() => setAsking('leave')}>
                    Leave
                  </button>
                )}
                {/* A way on if someone wandered off. For two, giving up does that. */}
                {isHost && (seats.length > 2 || !playing) && (
                  <button type="button" className="button" onClick={() => setAsking('end')}>
                    End game
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <div className="table-stage" data-game={game.id}>
        <LoadError>
          <Suspense fallback={<div className="game-loading" aria-busy="true" />}>
            <game.Board
              state={state}
              you={you}
              names={names}
              canMove={myTurn && playing && (free || !moving)}
              over={over}
              onMove={(move) => void makeMove(move)}
            />
          </Suspense>
        </LoadError>
      </div>
      <Confetti burst={confettiBurst} />

      {over && showResults && <TableResults room={room} winners={winners} names={names} scores={scores} match={match} team={team} onClose={() => setShowResults(false)} />}
      {question && !over && (
        <ConfirmDialog
          title={question.title}
          message={question.message}
          confirmLabel={question.confirm}
          onConfirm={confirm}
          onCancel={() => setAsking(null)}
        />
      )}
    </>
  )
}

/** The player has won: alone against the others, or with the whole team. */
const isWin = (winners: readonly number[] | null, you: number, team: boolean) =>
  winners !== null && winners.includes(you) && (team || winners.length === 1)

function resultText(winners: readonly number[], names: readonly string[], you: number, team: boolean): string {
  if (team) return winners.length ? (you >= 0 ? 'You did it together!' : 'They did it!') : 'Not this time'
  if (winners.length === 0) return 'Nobody is left.'
  if (winners.length === 1) return winners[0] === you ? 'You win!' : `${names[winners[0]]} wins`
  if (winners.length === names.length) return 'It’s a draw'
  return `${winners.map((seat) => (seat === you ? 'You' : names[seat])).join(' and ')} share first place`
}

interface TableResultsProps {
  room: RoomView
  match: MatchView
  winners: readonly number[]
  names: readonly string[]
  scores: readonly number[] | undefined
  team: boolean
  onClose: () => void
}

function TableResults({ room, match, winners, names, scores, team, onClose }: TableResultsProps) {
  const titleId = useId()
  const iWon = isWin(winners, match.you, team)
  const order = names
    .map((_, seat) => seat)
    .toSorted((a, b) => Number(winners.includes(b)) - Number(winners.includes(a)) || (scores ? scores[b] - scores[a] : 0))
  return (
    <Dialog labelledBy={titleId} onClose={onClose} className="win-dialog race-results">
      <DialogCloseButton onClick={onClose} />
      <div className={`win-emblem${iWon ? '' : ' is-plain'}`} aria-hidden="true">
        <Trophy />
      </div>
      <h2 id={titleId}>{resultText(winners, names, match.you, team)}</h2>
      <ol className="race-standings">
        {order.map((seat) => {
          const { id, name, out } = match.seats[seat]
          const wins = room.players.find((player) => player.id === id)?.wins ?? 0
          return (
            <li key={id} className={seat === match.you ? 'is-you' : undefined}>
              <span className="table-colour" data-seat={seat} aria-hidden="true" />
              <span className="race-player-name">{name}</span>
              {wins > 0 && (
                <span className="race-wins">
                  <Trophy aria-hidden="true" /> {wins}
                  <span className="sr-only"> {wins === 1 ? 'win' : 'wins'}</span>
                </span>
              )}
              <span className="race-result">
                {out ? 'Out' : (scores?.[seat] ?? (team ? '' : winners.length > 1 ? 'Draw' : winners.includes(seat) ? 'Won' : 'Lost'))}
              </span>
            </li>
          )
        })}
      </ol>
      <AfterGame room={room} decided again="Play again" />
    </Dialog>
  )
}
