import { CircleHelp } from 'lucide-react'
import { Suspense } from 'react'
import { LoadError } from '../components/LoadError'
import type { GameInfo } from '../games'

interface RaceRulesProps {
  game: GameInfo
  /** Opens the game's full help. */
  onShowHelp: () => void
}

/** What everyone should know before saying they are ready: how the game works, and how races do. */
export function RaceRules({ game, onShowHelp }: RaceRulesProps) {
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
        <button type="button" className="button" onClick={onShowHelp}>
          <CircleHelp aria-hidden="true" />
          Controls and tips
        </button>
      </div>
      <div>
        <h2>How the race works</h2>
        <ol className="help-rules">
          <li>Everyone gets the same puzzle at the same moment. The first to solve it wins.</li>
          <li>There are no hints and no auto-solver.</li>
          {game.raceNote && <li>{game.raceNote}</li>}
          <li>If everyone else gives up or leaves, the last one racing wins.</li>
        </ol>
      </div>
    </section>
  )
}
