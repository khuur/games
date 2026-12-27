import { Flag, Trophy } from 'lucide-react'
import { useId } from 'react'
import { Dialog, DialogCloseButton } from '../components/Dialog'
import { AfterGame } from './AfterGame'
import { placeOf, standings, type RoomView, type RoundView } from './protocol'
import { racerStatus } from './racerStatus'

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
  const winner = round.racers.find((racer) => racer.id === round.winnerId)
  const iWon = winner?.id === room.you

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

      <AfterGame room={room} decided={decided} again="Race again" />
    </Dialog>
  )
}
