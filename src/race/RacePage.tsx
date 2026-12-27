import type { GameInfo } from '../games'
import { navigate } from '../hooks/usePathname'
import { RaceEntry } from './RaceEntry'
import { RaceLobby } from './RaceLobby'
import { RaceRound } from './RaceRound'
import { codeInPath, RACE_PATH } from './racePath'
import { roomClient } from './roomClient'
import type { RoomSnapshot } from './roomClient'
import './race.css'

interface RacePageProps {
  games: readonly GameInfo[]
  /** The game a new room starts out with. */
  suggested: GameInfo
  snapshot: RoomSnapshot
  pathname: string
  /** True while the site covers the page, for example with the help dialog. */
  paused: boolean
  /** Opens the help of the room's game. */
  onShowHelp: () => void
}

/** Racing friends: getting into a room, its lobby, and the races themselves. */
export function RacePage({ games, suggested, snapshot, pathname, paused, onShowHelp }: RacePageProps) {
  const { room, entering, error, offline } = snapshot
  const invite = codeInPath(pathname)

  if (!room || (invite && invite !== room.code)) {
    return (
      <RaceEntry
        games={games}
        // A different invitation starts the form over.
        key={invite}
        invite={invite}
        entering={entering}
        offline={offline}
        error={error}
        onCreate={async (name, maxPlayers) => {
          const level = suggested.raceLevels[Math.min(1, suggested.raceLevels.length - 1)]
          if (await roomClient.create(name, suggested.id, level.id, maxPlayers)) navigate(RACE_PATH, { replace: true })
        }}
        onJoin={async (code, name) => {
          if (await roomClient.join(code, name)) navigate(RACE_PATH, { replace: true })
        }}
        onCancel={roomClient.leave}
      />
    )
  }

  const { round } = room
  const roundGame = round && games.find((game) => game.id === round.game)
  if (round && roundGame && round.racers.some((racer) => racer.id === room.you)) {
    return (
      <RaceRound
        key={`${room.code}:${round.number}`}
        room={room}
        round={round}
        game={roundGame}
        offline={offline}
        error={error}
        paused={paused}
      />
    )
  }
  return <RaceLobby games={games} room={room} offline={offline} error={error} onShowHelp={onShowHelp} />
}
