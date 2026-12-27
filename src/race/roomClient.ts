import { readTabStored, removeTabStored, writeTabStored } from '../lib/storage'
import {
  isPlaying,
  RACE_ENDPOINT,
  type RaceErrorCode,
  type RaceReport,
  type RaceRequest,
  type RaceResponse,
  type RoomView,
} from './protocol'

const SESSION_KEY = 'race:session'

/** How often to ask for news: quickly while playing, less so while nothing has happened for a while. */
const RACING_SYNC_MS = 1500
const LOBBY_SYNC_MS = 2000
const QUIET_SYNC_MS = 4000
const QUIET_AFTER_MS = 5 * 60_000
const REQUEST_TIMEOUT_MS = 8000
/** One lost request is nothing; from here on, say so. */
const OFFLINE_AFTER_FAILURES = 2

const NO_CONNECTION = "Couldn't reach the race server. Check your connection and try again."

const ERROR_TEXT: Record<RaceErrorCode, string> = {
  'bad-request': "That didn't work. Check the code and try again.",
  'no-room': 'There is no room with that code. It may have closed.',
  'not-in-room': 'You are no longer in that room. Join again with its code.',
  'room-full': 'That room is full.',
  'not-host': 'Only the host can do that.',
  'too-few-players': 'You need someone to race against first.',
  'nobody-ready': 'Nobody else is ready yet.',
  'round-running': 'This race is still running.',
  'bad-move': "That move isn't possible.",
  busy: 'The race server is busy. Try again.',
}

interface Session {
  code: string
  token: string
}

export interface RoomSnapshot {
  room: RoomView | null
  /** Creating, joining or getting back into a room. */
  entering: boolean
  error: string | null
  offline: boolean
}

type Send = (request: RaceRequest) => Promise<RaceResponse>

const isSession = (value: unknown): value is Session =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Session).code === 'string' &&
  typeof (value as Session).token === 'string'

export const post: Send = async (request) => {
  const response = await fetch(RACE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  // Anything that isn't our server's JSON (an error page, say) throws here, like a lost connection.
  return (await response.json()) as RaceResponse
}

/**
 * The player's seat in a race room. It keeps asking the server for news while anyone is listening,
 * sends along how the player's own game is going, and remembers the seat across reloads.
 */
export class RoomClient {
  #send: Send
  #listeners = new Set<() => void>()
  #session: Session | null
  #snapshot: RoomSnapshot
  #report: RaceReport | undefined
  #timer: ReturnType<typeof setTimeout> | undefined
  /** Requests go one at a time, so answers can't overtake each other. */
  #queue: Promise<unknown> = Promise.resolve()
  #failures = 0
  #lastNews = 0
  /** Server clock minus this device's, from the quickest recent answer. */
  #clockOffset = 0
  #quickestTrip = Infinity

  constructor(send: Send = post) {
    this.#send = send
    this.#session = readTabStored<Session | null>(SESSION_KEY, null, isSession)
    this.#snapshot = { room: null, entering: this.#session !== null, error: null, offline: false }
  }

  getSnapshot = (): RoomSnapshot => this.#snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    if (this.#listeners.size === 1) {
      document.addEventListener('visibilitychange', this.#onVisibilityChange)
      this.#syncNow()
    }
    return () => {
      this.#listeners.delete(listener)
      if (this.#listeners.size) return
      document.removeEventListener('visibilitychange', this.#onVisibilityChange)
      clearTimeout(this.#timer)
    }
  }

  /** The server's clock, as near as this device can tell. */
  now = (): number => Date.now() + this.#clockOffset

  create = (name: string, game: string, level: string, maxPlayers: number) =>
    this.#enter({ type: 'create', name, game, level, maxPlayers })
  join = (code: string, name: string) => this.#enter({ type: 'join', code, name })

  setup = (game: string, level: string) => this.#act((session) => ({ type: 'setup', ...session, game, level }))
  setReady = (ready: boolean) => this.#act((session) => ({ type: 'ready', ...session, ready }))
  move = (move: number | number[]) => {
    const number = this.#snapshot.room?.match?.number
    return this.#act((session) => {
      // Moves may queue up, so each counts those before it only when it is sent.
      const match = this.#snapshot.room?.match
      return match && match.number === number ? { type: 'move', ...session, match: number, turn: match.moves, move } : null
    })
  }
  resign = (match: number) => this.#act((session) => ({ type: 'resign', ...session, match }))
  start = () => this.#act((session) => ({ type: 'start', ...session }))
  backToLobby = () => this.#act((session) => ({ type: 'lobby', ...session }))

  leave = (): void => {
    const session = this.#session
    if (!session) return
    this.#forget(null)
    // If this gets lost, the server notices the silence.
    this.#queue = this.#queue.then(() => this.#send({ type: 'leave', ...session })).catch(() => {})
  }

  dismissError = (): void => {
    if (this.#snapshot.error) this.#update({ error: null })
  }

  /** Notes how the player's game is going, for the next sync. An outcome is final, and goes out at once. */
  report = (report: RaceReport): void => {
    if (this.#report?.round === report.round && this.#report.outcome) return
    this.#report = report
    if (report.outcome) this.#syncNow()
  }

  #onVisibilityChange = () => {
    if (document.visibilityState === 'visible') this.#syncNow()
  }

  #update(change: Partial<RoomSnapshot>): void {
    this.#snapshot = { ...this.#snapshot, ...change }
    this.#listeners.forEach((listener) => listener())
  }

  #forget(error: string | null): void {
    clearTimeout(this.#timer)
    this.#session = null
    this.#report = undefined
    this.#failures = 0
    removeTabStored(SESSION_KEY)
    this.#update({ room: null, entering: false, error, offline: false })
  }

  /** Sends a request once those before it are done, and learns the server's time from the answer. */
  #request(build: () => RaceRequest | null): Promise<RaceResponse | null> {
    const answer = this.#queue.then(async () => {
      const request = build()
      if (!request) return null
      const sentAt = Date.now()
      const response = await this.#send(request)
      const trip = Date.now() - sentAt
      if (response.ok && response.room) {
        const offset = response.room.now - (sentAt + trip / 2)
        // Quick answers tell the time best. A big jump means this device's clock was changed.
        if (trip <= this.#quickestTrip || Math.abs(offset - this.#clockOffset) > trip + 1000) this.#clockOffset = offset
        this.#quickestTrip = Math.min(trip, this.#quickestTrip + 20)
      }
      return response
    })
    this.#queue = answer.catch(() => {})
    return answer
  }

  async #enter(request: RaceRequest & { type: 'create' | 'join' }): Promise<boolean> {
    if (this.#snapshot.entering) return false
    this.leave()
    this.#update({ entering: true, error: null })
    try {
      const response = await this.#request(() => request)
      if (!response?.ok || !response.room || !response.token) {
        this.#update({ entering: false, error: response && !response.ok ? ERROR_TEXT[response.error] : NO_CONNECTION })
        return false
      }
      this.#session = { code: response.room.code, token: response.token }
      writeTabStored(SESSION_KEY, this.#session)
      this.#receive(response.room)
      return true
    } catch {
      this.#update({ entering: false, error: NO_CONNECTION })
      return false
    }
  }

  async #act(build: (session: Session) => RaceRequest | null): Promise<void> {
    const session = this.#session
    if (!session) return
    this.dismissError()
    try {
      const response = await this.#request(() => (this.#session === session ? build(session) : null))
      if (!response || this.#session !== session) return
      if (response.ok && response.room) this.#receive(response.room)
      else if (!response.ok) this.#refused(response.error)
    } catch {
      if (this.#session === session) this.#update({ error: NO_CONNECTION })
    }
  }

  #refused(error: RaceErrorCode): void {
    if (error === 'no-room' || error === 'not-in-room') this.#forget(ERROR_TEXT[error])
    else this.#update({ error: ERROR_TEXT[error] })
  }

  #receive(room: RoomView): void {
    const { room: before } = this.#snapshot
    const news = JSON.stringify([room.players, room.round, room.match, room.game, room.level])
    if (!before || news !== JSON.stringify([before.players, before.round, before.match, before.game, before.level])) {
      this.#lastNews = Date.now()
    }
    this.#failures = 0
    this.#update({ room, entering: false, offline: false })
    this.#schedule()
  }

  #schedule(): void {
    clearTimeout(this.#timer)
    if (!this.#session || !this.#listeners.size) return
    const { room } = this.#snapshot
    const playing = room !== null && isPlaying(room)
    const quiet = Date.now() - this.#lastNews > QUIET_AFTER_MS
    const delay = quiet ? QUIET_SYNC_MS : playing ? RACING_SYNC_MS : LOBBY_SYNC_MS
    this.#timer = setTimeout(() => this.#syncNow(), delay)
  }

  #syncNow(): void {
    const session = this.#session
    if (!session) return
    clearTimeout(this.#timer)
    void this.#sync(session)
  }

  async #sync(session: Session): Promise<void> {
    try {
      const response = await this.#request(() =>
        this.#session === session ? { type: 'sync', ...session, report: this.#report } : null,
      )
      if (!response || this.#session !== session) return
      if (response.ok) {
        if (response.room) this.#receive(response.room)
        return
      }
      if (response.error !== 'busy') {
        this.#refused(response.error)
        this.#schedule()
        return
      }
    } catch {
      if (this.#session !== session) return
    }
    this.#failures++
    if (this.#failures >= OFFLINE_AFTER_FAILURES) this.#update({ offline: true })
    this.#schedule()
  }
}

export const roomClient = new RoomClient()
