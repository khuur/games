import { Repeat, Settings2 } from 'lucide-react'
import { MIN_RACERS, readyPlayers, type RoomView } from './protocol'
import { roomClient } from './roomClient'
import { ReadyButton, StartButton } from './StartControls'

interface AfterGameProps {
  room: RoomView
  /** The game has been decided, so the host can go on. */
  decided: boolean
  /** What the host's button says. */
  again: string
}

/** The end of the results: the way to another game, for the host and for guests. */
export function AfterGame({ room, decided, again }: AfterGameProps) {
  const isHost = room.you === room.hostId
  const host = room.players.find((player) => player.id === room.hostId)
  const enough = room.players.length >= MIN_RACERS

  const note = (() => {
    if (!decided) return 'The others are still playing.'
    if (!enough) return 'Everyone else has left the room.'
    if (isHost) return readyPlayers(room).length < MIN_RACERS ? 'Waiting for someone to be ready for another.' : null
    const ready = room.players.find((player) => player.id === room.you)?.ready
    return ready ? `Waiting for ${host?.name ?? 'the host'} to start the next one.` : 'Up for another?'
  })()

  return (
    <>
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
            {enough && <StartButton room={room} icon={<Repeat aria-hidden="true" />} label={again} />}
          </>
        ) : (
          <>
            <button type="button" className="button" onClick={roomClient.leave}>
              Leave the room
            </button>
            {!isHost && enough && <ReadyButton room={room} />}
          </>
        )}
      </div>
    </>
  )
}
