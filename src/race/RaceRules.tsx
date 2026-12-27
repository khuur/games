import { CircleHelp } from 'lucide-react'
import { Suspense } from 'react'
import { LoadError } from '../components/LoadError'
import { isTableGame, type TableGame } from '../table'
import type { RoomGame } from './roomGames'

interface RaceRulesProps {
  game: RoomGame
  /** How many the room holds. */
  maxPlayers: number
  /** Opens the game's full help. */
  onShowHelp: () => void
}

/** What everyone should know before saying they are ready: how the game works, and how races do. */
export function RaceRules({ game, maxPlayers, onShowHelp }: RaceRulesProps) {
  return (
    <section className="race-panel race-rules" aria-label="Rules">
      <div>
        <h2>How to play {game.title}</h2>
        {/* The game's own help, of which race.css shows the part before the controls: the rules. */}
        <div className="race-game-rules">
          <LoadError key={game.id}>
            <Suspense fallback={<p>Loading…</p>}>
              <game.Help />
            </Suspense>
          </LoadError>
        </div>
        {!isTableGame(game) && (
          <button type="button" className="button" onClick={onShowHelp}>
            <CircleHelp aria-hidden="true" />
            Controls and tips
          </button>
        )}
      </div>
      {isTableGame(game) ? <TableRulesNote game={game} maxPlayers={maxPlayers} /> : <RaceNote raceNote={game.raceNote} />}
    </section>
  )
}

function TableRulesNote({ game, maxPlayers }: { game: TableGame; maxPlayers: number }) {
  const [fewest, most] = game.players
  const team = game.group === 'together'
  return (
    <div>
      <h2>How it works here</h2>
      <ol className="help-rules">
        {maxPlayers > most && (
          <li>
            {fewest === most ? `It is a game for ${most}.` : `It is a game for ${fewest} to ${most}.`} If more are ready,
            those who waited longest play and the others watch.
          </li>
        )}
        {team ? (
          <li>You are one team: you win or lose together.</li>
        ) : (
          <>
            <li>Another player starts every time.</li>
            <li>If everyone else gives up or leaves, the last one left wins.</li>
          </>
        )}
      </ol>
    </div>
  )
}

function RaceNote({ raceNote }: { raceNote?: string }) {
  return (
      <div>
        <h2>How the race works</h2>
        <ol className="help-rules">
          <li>Everyone gets the same puzzle at the same moment. The first to solve it wins.</li>
          <li>There are no hints and no auto-solver.</li>
          {raceNote && <li>{raceNote}</li>}
          <li>If everyone else gives up or leaves, the last one racing wins.</li>
        </ol>
      </div>
  )
}
