import { useId, type MouseEvent } from 'react'
import type { RoomGame } from '../race/roomGames'
import { Dialog, DialogCloseButton } from './Dialog'

type PickerGame = Pick<RoomGame, 'id' | 'path' | 'title' | 'blurb' | 'group' | 'Icon'>

interface GamePickerProps<T extends PickerGame> {
  title?: string
  games: readonly T[]
  currentId: string | null
  onSelect: (game: T) => void
  onClose: () => void
}

const GROUPS: { id: PickerGame['group']; title: string }[] = [
  { id: 'versus', title: 'Against each other' },
  { id: 'together', title: 'Together, as a team' },
  { id: 'moves', title: 'Move puzzles' },
  { id: 'logic', title: 'Logic puzzles' },
]

/** Every game at a glance, grouped, with a line about each. */
export function GamePicker<T extends PickerGame>({ title = 'All games', games, currentId, onSelect, onClose }: GamePickerProps<T>) {
  const titleId = useId()

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, game: T) => {
    // Leave ctrl/cmd/middle clicks to the browser, so they still open a new tab.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    onSelect(game)
  }

  return (
    <Dialog labelledBy={titleId} onClose={onClose} className="picker-dialog">
      <DialogCloseButton onClick={onClose} />
      <h2 id={titleId}>{title}</h2>
      {GROUPS.filter(({ id }) => games.some((game) => game.group === id)).map((group) => (
        <section key={group.id} aria-label={group.title}>
          <h3>{group.title}</h3>
          <ul className="picker-grid">
            {games
              .filter((game) => game.group === group.id)
              .map((game) => (
                <li key={game.id}>
                  <a
                    href={game.path}
                    className="picker-card"
                    aria-current={game.id === currentId ? 'page' : undefined}
                    data-autofocus={game.id === currentId || undefined}
                    onClick={(event) => handleClick(event, game)}
                  >
                    <game.Icon />
                    <span className="picker-text">
                      <span className="picker-name">{game.title}</span>
                      <span className="picker-blurb">{game.blurb}</span>
                    </span>
                  </a>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </Dialog>
  )
}
