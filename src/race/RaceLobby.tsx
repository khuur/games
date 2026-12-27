import { Check, Copy, Crown, Flag, LogOut, Share2, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { GamePicker } from '../components/GamePicker'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { plural } from '../lib/format'
import { DUEL_PLAYERS, isDecided, MIN_RACERS, readyPlayers, type RoomView } from './protocol'
import { isTableGame } from '../table'
import { inviteLink } from './racePath'
import { RacerTrack } from './RacerTrack'
import { RaceRules } from './RaceRules'
import { roomClient } from './roomClient'
import { startingLevel, type RoomGame } from './roomGames'
import { ReadyButton, StartButton } from './StartControls'

interface RaceLobbyProps {
  games: readonly RoomGame[]
  room: RoomView
  offline: boolean
  error: string | null
  onShowHelp: () => void
  /** The host picked another game. */
  onPick: (game: RoomGame) => void
}

/** Where players gather: the code to share, who is here and ready, the game the host picks and its rules. */
export function RaceLobby({ games, room, offline, error, onShowHelp, onPick }: RaceLobbyProps) {
  const [picking, setPicking] = useState(false)
  const isHost = room.you === room.hostId
  const host = room.players.find((player) => player.id === room.hostId)
  const game = games.find((candidate) => candidate.id === room.game) ?? games[0]
  const versus = isTableGame(game)
  const seats = versus ? game.players[1] : Infinity
  const running = room.round !== null && !isDecided(room.round)
  const enough = room.players.length >= MIN_RACERS
  const ready = readyPlayers(room)
  const iAmReady = ready.some((player) => player.id === room.you)

  const status = (() => {
    if (offline) return 'Connection lost. Reconnecting…'
    if (error) return error
    if (running) return 'A race is on. You can join the next one.'
    if (!enough) {
      return room.maxPlayers === DUEL_PLAYERS
        ? 'Tell your opponent the code, and wait for them to join.'
        : 'Share the code, and wait for someone to join.'
    }
    if (!isHost) return iAmReady ? `Waiting for ${host?.name ?? 'the host'} to start.` : 'Read the rules, then say you are ready.'
    if (ready.length > seats) return `Only ${seats} can play this at a time. The others watch, and play the next one.`
    if (ready.length === room.players.length) return `Everyone is ready. Start the ${versus ? 'game' : 'race'}!`
    if (ready.length < MIN_RACERS) return room.maxPlayers === DUEL_PLAYERS ? 'Waiting for your opponent to be ready.' : 'Waiting for the others to be ready.'
    return 'Some are not ready yet. They sit out if you start now.'
  })()

  return (
    <div className="race-lobby">
      <section className="race-panel race-invite" aria-label="Invite">
        <h2>Join code</h2>
        <p className="race-code">{room.code}</p>
        <InviteButtons code={room.code} />
      </section>

      <section className="race-panel" aria-label="Players">
        <h2>
          Players <span className="race-count">{`${room.players.length} of ${room.maxPlayers}`}</span>
        </h2>
        <ul className="race-players">
          {room.players.map((player) => (
            <li key={player.id} className={player.away ? 'is-away' : undefined}>
              <span className="race-player-name">{player.name}</span>
              {player.id === room.you && <span className="race-tag">You</span>}
              {player.id === room.hostId && (
                <span className="race-tag">
                  <Crown aria-hidden="true" /> Host
                </span>
              )}
              {player.away && <span className="race-tag">Away</span>}
              {player.id !== room.hostId && (
                <span className={`race-tag${player.ready ? ' is-ready' : ''}`}>
                  {player.ready && <Check aria-hidden="true" />}
                  {player.ready ? 'Ready' : 'Not ready'}
                </span>
              )}
              {player.wins > 0 && (
                <span className="race-wins" title={plural(player.wins, 'win')}>
                  <Trophy aria-hidden="true" /> {player.wins}
                  <span className="sr-only"> {player.wins === 1 ? 'win' : 'wins'}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
        {running && room.round && (
          <ul className="race-tracks" aria-label="The race so far">
            {room.round.racers.map((racer) => (
              <RacerTrack key={racer.id} racer={racer} isYou={false} away={false} />
            ))}
          </ul>
        )}
      </section>

      <section className="race-panel" aria-label="Next game">
        <h2>Next game</h2>
        <div className="race-game-choice">
          <game.Icon />
          <span className="picker-text">
            <span className="picker-name">{game.title}</span>
            <span className="picker-blurb">
              {isHost ? game.blurb : (game.raceLevels.find((level) => level.id === room.level)?.name ?? room.level)}
            </span>
          </span>
          {isHost && (
            <button type="button" className="button" onClick={() => setPicking(true)}>
              Change
            </button>
          )}
        </div>
        {isHost && (
          <div className="choice-group race-levels" role="group" aria-label="Level">
            {game.raceLevels.map((level) => (
              <button
                key={level.id}
                type="button"
                className="choice"
                aria-pressed={level.id === room.level}
                onClick={() => {
                  if (level.id !== room.level) void roomClient.setup(game.id, level.id)
                }}
              >
                {level.name}
              </button>
            ))}
          </div>
        )}
      </section>

      <RaceRules game={game} maxPlayers={room.maxPlayers} onShowHelp={onShowHelp} />

      {/* Stays in view on small screens, where the rules push it down. */}
      <div className="race-footer">
        <p className={`race-status${offline || error ? ' is-error' : ''}`} role="status">
          {status}
        </p>
        <div className="race-actions">
          <button type="button" className="button" onClick={roomClient.leave}>
            <LogOut aria-hidden="true" />
            Leave
          </button>
          {isHost ? (
            <StartButton room={room} disabled={running} seats={seats} icon={<Flag aria-hidden="true" />} label={versus ? 'Start game' : 'Start race'} />
          ) : (
            <ReadyButton room={room} />
          )}
        </div>
      </div>

      {picking && (
        <GamePicker
          title="Pick a game"
          games={games}
          currentId={game.id}
          onSelect={(next) => {
            setPicking(false)
            if (next.id === game.id) return
            onPick(next)
            void roomClient.setup(next.id, startingLevel(next))
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

function InviteButtons({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  // Phones have a share sheet worth opening; elsewhere a copied link is handier.
  const touch = useMediaQuery('(pointer: coarse)')
  const link = inviteLink(code)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  if (touch && 'share' in navigator) {
    return (
      <button
        type="button"
        className="button"
        // Closing the share sheet without picking anything counts as an error, but isn't one.
        onClick={() => void navigator.share({ title: 'Play with me!', url: link }).catch(() => {})}
      >
        <Share2 aria-hidden="true" />
        Share invite
      </button>
    )
  }
  // Browsers only allow copying on secure pages. Without it, the code itself still does the job.
  if (!navigator.clipboard) return null
  return (
    <button
      type="button"
      className="button"
      onClick={() => {
        navigator.clipboard.writeText(link).then(
          () => setCopied(true),
          () => {},
        )
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : 'Copy invite link'}</span>
    </button>
  )
}
