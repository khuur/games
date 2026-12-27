import type { GameInfo } from '../games'
import { useStoredState } from '../hooks/useStoredState'
import { TABLE_GAMES } from '../table'
import { TableMatch } from '../table/TableMatch'
import { navigate } from '../hooks/usePathname'
import { RaceEntry } from './RaceEntry'
import { RaceLobby } from './RaceLobby'
import { RaceRound } from './RaceRound'
import { codeInPath, RACE_PATH } from './racePath'
import { roomClient } from './roomClient'
import type { RoomSnapshot } from './roomClient'
import { startingLevel, type RoomGame } from './roomGames'
import './race.css'

interface RacePageProps {
  games: readonly GameInfo[]
  snapshot: RoomSnapshot
  pathname: string
  /** True while the site covers the page, for example with the help dialog. */
  paused: boolean
  /** Opens the help of the room's game. */
  onShowHelp: () => void
}

const isText = (value: unknown): value is string => typeof value === 'string'

/** Playing with others: getting into a room, its lobby, the races and the games against each other. */
export function RacePage({ games, snapshot, pathname, paused, onShowHelp }: RacePageProps) {
  const { room, entering, error, offline } = snapshot
  const invite = codeInPath(pathname)
  const roomGames: readonly RoomGame[] = [...TABLE_GAMES, ...games]
  // A new room starts out with the game the player picked last time.
  const [lastPick, setLastPick] = useStoredState('race:pick', TABLE_GAMES[0].id, isText)

  if (!room || (invite && invite !== room.code)) {
    return (
      <RaceEntry
        games={roomGames}
        // A different invitation starts the form over.
        key={invite}
        invite={invite}
        entering={entering}
        offline={offline}
        error={error}
        onCreate={async (name, maxPlayers) => {
          const game = roomGames.find(({ id }) => id === lastPick) ?? roomGames[0]
          if (await roomClient.create(name, game.id, startingLevel(game), maxPlayers)) navigate(RACE_PATH, { replace: true })
        }}
        onJoin={async (code, name) => {
          if (await roomClient.join(code, name)) navigate(RACE_PATH, { replace: true })
        }}
        onCancel={roomClient.leave}
      />
    )
  }

  const { round, match } = room
  const matchGame = match && TABLE_GAMES.find((game) => game.id === match.game)
  // Whoever isn't playing watches. The server keeps from them what they shouldn't see.
  if (match && matchGame) {
    return <TableMatch key={`${room.code}:${match.number}`} room={room} match={match} game={matchGame} offline={offline} error={error} />
  }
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
  return (
    <RaceLobby
      games={roomGames}
      room={room}
      offline={offline}
      error={error}
      onShowHelp={onShowHelp}
      onPick={(game) => setLastPick(game.id)}
    />
  )
}
