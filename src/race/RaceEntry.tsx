import { DoorOpen, LoaderCircle, Plus } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useStoredState } from '../hooks/useStoredState'
import { CODE_LENGTH, MAX_NAME_LENGTH, MAX_PLAYERS, normalizeCode } from './protocol'

interface RaceEntryProps {
  /** The code from an invitation link, or ''. */
  invite: string
  entering: boolean
  offline: boolean
  error: string | null
  onCreate: (name: string) => void
  onJoin: (code: string, name: string) => void
  onCancel: () => void
}

const isName = (value: unknown): value is string => typeof value === 'string' && value.length <= MAX_NAME_LENGTH

/** Asks for a name, then opens a new room or joins a friend's with its code. */
export function RaceEntry({ invite, entering, offline, error, onCreate, onJoin, onCancel }: RaceEntryProps) {
  const [name, setName] = useStoredState('race:name', '', isName)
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
  const missing = (needsCode: boolean): boolean => {
    const problem = !name.trim()
      ? { id: nameId, text: 'Enter your name first, so the others know who they are racing.' }
      : needsCode && code.length < CODE_LENGTH
        ? { id: codeId, text: `Codes have ${CODE_LENGTH} letters.` }
        : null
    setAsked(problem?.text ?? null)
    if (problem) document.getElementById(problem.id)?.focus()
    return problem !== null
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!missing(true)) onJoin(code, name)
  }

  const message = asked ?? error

  return (
    <form className="race-panel race-entry" onSubmit={submit} noValidate>
      <header>
        <h2>{invite ? 'You are invited to a race' : 'Race your friends'}</h2>
        <p>
          Everyone in the room gets the same puzzle at the same moment, and the first to solve it wins. For 2 to{' '}
          {MAX_PLAYERS} players, each on their own device.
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
            placeholder={'•'.repeat(CODE_LENGTH)}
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
          if (!missing(false)) onCreate(name)
        }}
      >
        <Plus aria-hidden="true" />
        Create a room
      </button>
    </form>
  )
}
