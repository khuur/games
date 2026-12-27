import { DoorOpen, LoaderCircle, Plus } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { useStoredState } from '../hooks/useStoredState'
import { OpenRooms } from './OpenRooms'
import { DUEL_PLAYERS, MAX_CODE_LENGTH, MAX_NAME_LENGTH, MAX_PLAYERS, MIN_CODE_LENGTH, normalizeCode } from './protocol'
import type { RoomGame } from './roomGames'

interface RaceEntryProps {
  games: readonly RoomGame[]
  /** The code from an invitation link, or ''. */
  invite: string
  entering: boolean
  offline: boolean
  error: string | null
  onCreate: (name: string, maxPlayers: number) => void
  onJoin: (code: string, name: string) => void
  onCancel: () => void
}

const isName = (value: unknown): value is string => typeof value === 'string' && value.length <= MAX_NAME_LENGTH

type Mode = 'duel' | 'group'

const MODES: readonly { value: Mode; label: string }[] = [
  { value: 'duel', label: `${DUEL_PLAYERS} players` },
  { value: 'group', label: `Up to ${MAX_PLAYERS} players` },
]

const isMode = (value: unknown): value is Mode => MODES.some((mode) => mode.value === value)

/** Asks for a name, then opens a new room, joins a friend's with its code, or one from the list. */
export function RaceEntry({ games, invite, entering, offline, error, onCreate, onJoin, onCancel }: RaceEntryProps) {
  const [name, setName] = useStoredState('race:name', '', isName)
  const [mode, setMode] = useStoredState<Mode>('race:mode', 'duel', isMode)
  const [code, setCode] = useState(invite)
  const [asked, setAsked] = useState<string | null>(null)
  const nameId = useId()
  const codeId = useId()
  const errorId = useId()

  if (entering) {
    return (
      <section className="race-panel race-entering" aria-busy="true">
        <LoaderCircle className="race-spinner" aria-hidden="true" />
        <p role="status">{offline ? 'No connection. Still trying…' : 'Getting into the room…'}</p>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      </section>
    )
  }

  /** Checks the form in the order it is filled in, and moves to the first thing missing. */
  const missing = (joining: string | null): boolean => {
    const problem = !name.trim()
      ? { id: nameId, text: 'Enter your name first, so the others know who they are playing.' }
      : joining !== null && joining.length < MIN_CODE_LENGTH
        ? { id: codeId, text: `Codes are words of ${MIN_CODE_LENGTH} to ${MAX_CODE_LENGTH} letters.` }
        : null
    setAsked(problem?.text ?? null)
    if (problem) document.getElementById(problem.id)?.focus()
    return problem !== null
  }

  const joinRoom = (wanted: string) => {
    if (!missing(wanted)) onJoin(wanted, name)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    joinRoom(code)
  }

  const message = asked ?? error
  const duel = mode === 'duel'

  return (
    <div className="race-welcome">
      <form className="race-panel race-entry" onSubmit={submit} noValidate>
        {/* Whoever is invited joins the room as it is. */}
        {!invite && <ChoiceGroup label="Players" options={MODES} value={mode} onChange={setMode} />}
        <header>
          <h2>{invite ? 'You are invited to play' : duel ? 'One against one' : 'Play with friends'}</h2>
          <p>
            {invite
              ? 'Enter your name and join. Each plays on their own device.'
              : duel
                ? 'Play Checkers, Sea Battle and more against each other, team up in Sudoku or Fireworks, or race to solve the same puzzle. Each on your own device.'
                : 'Play Liar’s Dice or Pairs against each other, clear a minefield together, or race to solve the same puzzle. Everyone on their own device.'}
          </p>
        </header>

        <div className="race-field">
          <label htmlFor={nameId}>Your name</label>
          <input
            id={nameId}
            className="race-input"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="nickname"
            enterKeyHint={invite ? 'go' : 'next'}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="race-field">
          <label htmlFor={codeId}>Join code</label>
          <div className="race-join">
            <input
              id={codeId}
              className="race-input race-code-input"
              value={code}
              placeholder="TIGER"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-describedby={message ? errorId : undefined}
              onChange={(event) => setCode(normalizeCode(event.target.value))}
            />
            <button type="submit" className="button button-primary">
              <DoorOpen aria-hidden="true" />
              Join
            </button>
          </div>
        </div>

        <p className="race-error" id={errorId} role="alert">
          {message}
        </p>

        <div className="race-or">or</div>

        <button
          type="button"
          className={`button${invite ? '' : ' button-primary'}`}
          onClick={() => {
            if (!missing(null)) onCreate(name, duel ? DUEL_PLAYERS : MAX_PLAYERS)
          }}
        >
          <Plus aria-hidden="true" />
          {duel ? `Create a room for ${DUEL_PLAYERS}` : `Create a room for up to ${MAX_PLAYERS}`}
        </button>
      </form>
      <OpenRooms games={games} onJoin={joinRoom} />
    </div>
  )
}
