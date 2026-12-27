import { Flag, Repeat, Settings2, Trophy } from 'lucide-react'
import { useId } from 'react'
import { Dialog, DialogCloseButton } from '../components/Dialog'
import { MIN_RACERS, placeOf, standings, type RoomView, type RoundView } from './protocol'
import { racerStatus } from './racerStatus'
import { roomClient } from './roomClient'

interface RaceResultsProps {
  room: RoomView
  round: RoundView
  /** The race has a winner (or nobody left), so the host can go on. */
  decided: boolean
  onClose: () => void
}

/** Who came where, updated live while others are still racing, and the way to the next race. */
export function RaceResults({ room, round, decided, onClose }: RaceResultsProps) {
  const titleId = useId()
  const isHost = room.you === room.hostId
  const host = room.players.find((player) => player.id === room.hostId)
  const winner = round.racers.find((racer) => racer.id === round.winnerId)
  const iWon = winner?.id === room.you
  const enough = room.players.length >= MIN_RACERS

  const note = (() => {
    if (!decided) return 'The others are still racing.'
    if (!enough) return 'Everyone else has left the room.'
    return isHost ? null : `Waiting for ${host?.name ?? 'the host'} to start the next race.`
  })()

  return (
    <Dialog labelledBy={titleId} onClose={onClose} className="win-dialog race-results">
      <DialogCloseButton onClick={onClose} />
      <div className={`win-emblem${iWon ? '' : ' is-plain'}`} aria-hidden="true">
        {iWon ? <Trophy /> : <Flag />}
      </div>
      <h2 id={titleId}>{iWon ? 'You win!' : winner ? `${winner.name} wins` : decided ? 'Nobody made it' : 'You are out'}</h2>

      <ol className="race-standings">
        {standings(round).map((racer) => {
          const wins = room.players.find((player) => player.id === racer.id)?.wins
          return (
            <li key={racer.id} className={racer.id === room.you ? 'is-you' : undefined}>
              <span className="race-place">{racer.out ? '–' : placeOf(racer, round)}</span>
              <span className="race-player-name">{racer.name}</span>
              {wins !== undefined && wins > 0 && (
                <span className="race-wins">
                  <Trophy aria-hidden="true" /> {wins}
                  <span className="sr-only"> {wins === 1 ? 'win' : 'wins'}</span>
                </span>
              )}
              <span className="race-result">{racerStatus(racer)}</span>
            </li>
          )
        })}
      </ol>

      {note && (
        <p className="win-note" role="status">
          {note}
        </p>
      )}

      <div className="dialog-actions">
        {isHost && decided ? (
          <>
            <button type="button" className="button" onClick={() => void roomClient.backToLobby()}>
              <Settings2 aria-hidden="true" />
              Change game
            </button>
            {enough && (
              <button type="button" className="button button-primary" data-autofocus onClick={() => void roomClient.start()}>
                <Repeat aria-hidden="true" />
                Race again
              </button>
            )}
          </>
        ) : (
          <button type="button" className="button" onClick={roomClient.leave}>
            Leave the room
          </button>
        )}
      </div>
    </Dialog>
  )
}
