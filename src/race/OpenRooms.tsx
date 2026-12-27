import { useEffect, useId, useState } from 'react'
import type { RoomSummary } from './protocol'
import { post } from './roomClient'
import type { RoomGame } from './roomGames'

const REFRESH_MS = 4000

/** Every open room, refreshed while the page is in view. Null until the first answer. */
function useOpenRooms() {
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const refresh = async () => {
      if (document.visibilityState === 'visible') {
        const response = await post({ type: 'rooms' }).catch(() => null)
        if (stopped) return
        const list = response?.ok && response.room === null ? response.rooms : undefined
        setFailed(!list)
        if (list) setRooms(list)
      }
      timer = setTimeout(() => void refresh(), REFRESH_MS)
    }
    void refresh()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [])

  return { rooms, failed }
}

interface OpenRoomsProps {
  games: readonly RoomGame[]
  onJoin: (code: string) => void
}

/** The rooms of all games in one list, to join with a press. */
export function OpenRooms({ games, onJoin }: OpenRoomsProps) {
  const { rooms, failed } = useOpenRooms()
  const titleId = useId()

  return (
    <section className="race-panel race-rooms" aria-labelledby={titleId}>
      <h2 id={titleId}>
        Open rooms {rooms !== null && rooms.length > 0 && <span className="race-count">{rooms.length}</span>}
      </h2>
      {failed ? (
        <p className="race-rooms-empty">Couldn&apos;t load the rooms. Trying again…</p>
      ) : rooms === null ? (
        <p className="race-rooms-empty">Looking for rooms…</p>
      ) : rooms.length === 0 ? (
        <p className="race-rooms-empty">No open rooms right now. Create one, and it shows up here for everyone.</p>
      ) : (
        <ul>
          {rooms.map((room) => {
            const game = games.find(({ id }) => id === room.game)
            const level = game?.raceLevels.find(({ id }) => id === room.level)?.name
            const full = room.players >= room.maxPlayers
            return (
              <li key={room.code}>
                {game && <game.Icon />}
                <span className="picker-text">
                  <span className="picker-name">{room.code}</span>
                  <span className="picker-blurb">
                    {[game?.title ?? room.game, level].filter(Boolean).join(' · ')}
                    <br />
                    {`${room.host} · ${room.players} of ${room.maxPlayers} players${room.racing ? ' · playing now' : ''}`}
                  </span>
                </span>
                <button
                  type="button"
                  className="button"
                  disabled={full}
                  aria-label={full ? `${room.code} is full` : `Join ${room.code}`}
                  onClick={() => onJoin(room.code)}
                >
                  {full ? 'Full' : 'Join'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
