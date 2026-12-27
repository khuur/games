import {
  MAX_PLAYERS,
  MIN_CODE_LENGTH,
  MIN_RACERS,
  normalizeCode,
  type RaceErrorCode,
  type RaceReport,
  type RaceRequest,
  type RaceResponse,
  type RoomSummary,
} from '../src/race/protocol.ts'
import {
  backToLobby,
  createRoom,
  dropSilent,
  isExpired,
  join,
  leave,
  play,
  playerOf,
  RaceError,
  randomCode,
  resign,
  setReady,
  setup,
  start,
  summarize,
  sync,
  viewFor,
  type Room,
} from './room.ts'
import type { RoomStore } from './store.ts'

const MAX_BODY_LENGTH = 2000
const WRITE_ATTEMPTS = 10
/** Many more words to try, since on a busy day most of them may be in use. */
const CODE_ATTEMPTS = 60

const STATUS: Record<RaceErrorCode, number> = {
  'bad-request': 400,
  'no-room': 404,
  'not-in-room': 403,
  'room-full': 409,
  'not-host': 403,
  'too-few-players': 409,
  'nobody-ready': 409,
  'round-running': 409,
  'bad-move': 409,
  busy: 503,
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.length <= 100
/** Puzzles and their levels are only names to the server; the browsers know what they mean. */
const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,32}$/.test(value)

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0
/** Whether it is a legal one is up to the rules of the game. */
const isMove = (value: unknown): value is number | number[] =>
  isCount(value) || (Array.isArray(value) && value.length <= 10 && value.every(isCount))

const isRoomSize = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= MIN_RACERS && (value as number) <= MAX_PLAYERS

function parseReport(value: unknown): RaceReport | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const { round, progress, outcome } = value as Record<string, unknown>
  if (!Number.isInteger(round) || typeof progress !== 'number' || !Number.isFinite(progress)) return undefined
  return { round: round as number, progress, outcome: outcome === 'solved' || outcome === 'out' ? outcome : null }
}

function parseRequest(text: string): RaceRequest | null {
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof body !== 'object' || body === null) return null
  const { type, name, code: typedCode, token, game, level, report, ready, maxPlayers = MAX_PLAYERS, match, turn, move } =
    body as Record<string, unknown>

  if (type === 'create') {
    return isText(name) && isId(game) && isId(level) && isRoomSize(maxPlayers)
      ? { type, name, game, level, maxPlayers }
      : null
  }
  if (type === 'rooms') return { type }
  const code = isText(typedCode) ? normalizeCode(typedCode) : ''
  if (code.length < MIN_CODE_LENGTH) return null
  if (type === 'join') return isText(name) ? { type, code, name } : null
  if (!isText(token)) return null
  if (type === 'sync') return { type, code, token, report: parseReport(report) }
  if (type === 'ready') return typeof ready === 'boolean' ? { type, code, token, ready } : null
  if (type === 'setup') return isId(game) && isId(level) ? { type, code, token, game, level } : null
  if (type === 'move') {
    return isCount(match) && isCount(turn) && isMove(move) ? { type, code, token, match, turn, move } : null
  }
  if (type === 'resign') return isCount(match) ? { type, code, token, match } : null
  if (type === 'start' || type === 'lobby' || type === 'leave') return { type, code, token }
  return null
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** What a request makes of the room, and whose eyes to show it through (nobody's after leaving). */
function apply(room: Room, request: Exclude<RaceRequest, { type: 'create' | 'rooms' }>, now: number): { next: Room; token: string | null } {
  switch (request.type) {
    case 'join': {
      const joined = join(room, request.name, now)
      return { next: joined.room, token: joined.player.token }
    }
    case 'sync':
      return { next: sync(room, request.token, request.report, now), token: request.token }
    case 'ready':
      return { next: setReady(room, request.token, request.ready), token: request.token }
    case 'setup':
      return { next: setup(room, request.token, request.game, request.level), token: request.token }
    case 'move':
      return { next: play(room, request.token, request.match, request.turn, request.move), token: request.token }
    case 'resign':
      return { next: resign(room, request.token, request.match), token: request.token }
    case 'start':
      return { next: start(room, request.token, now), token: request.token }
    case 'lobby':
      return { next: backToLobby(room, request.token), token: request.token }
    case 'leave':
      return { next: leave(room, request.token), token: null }
  }
}

async function answer(request: RaceRequest, store: RoomStore, clock: () => number): Promise<RaceResponse> {
  if (request.type === 'rooms') {
    const now = clock()
    const rooms = (await store.list()).flatMap((room) => summarize(room, now) ?? [])
    // Rooms that wait for players first and full ones last; then by name, so the list doesn't jump about.
    const rank = (room: RoomSummary) => (room.players >= room.maxPlayers ? 2 : room.racing ? 1 : 0)
    rooms.sort((a, b) => rank(a) - rank(b) || (a.code < b.code ? -1 : 1))
    return { ok: true, room: null, rooms }
  }

  if (request.type === 'create') {
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
      const now = clock()
      const { name, game, level, maxPlayers = MAX_PLAYERS } = request
      const { room, player } = createRoom(randomCode(), name, game, level, maxPlayers, now)
      // A word nobody uses any more can be taken over; if it is in use, another gets its turn.
      const taken = await store.read(room.code)
      if (taken && !isExpired(taken.room, now)) continue
      if (await store.write(room, taken?.version ?? null)) return { ok: true, room: viewFor(room, player, now), token: player.token }
    }
    throw new RaceError('busy')
  }

  // The time a request arrived is what counts for a race, however long writing it down takes.
  const now = clock()
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    // Players of one room write to the same record. Whoever comes second reads it again.
    if (attempt) await pause(Math.random() * 40 * attempt)
    const stored = await store.read(request.code)
    if (!stored || isExpired(stored.room, now)) throw new RaceError('no-room')
    const room = dropSilent(stored.room, now, 'token' in request ? request.token : undefined)
    const { next, token } = apply(room, request, now)
    if (!next.players.length) {
      await store.remove(next.code)
      return { ok: true, room: null }
    }
    if (next !== stored.room && !(await store.write({ ...next, updatedAt: now }, stored.version))) continue
    if (token === null) return { ok: true, room: null }
    const view = viewFor(next, playerOf(next, token), now)
    return request.type === 'join' ? { ok: true, room: view, token } : { ok: true, room: view }
  }
  throw new RaceError('busy')
}

/** The whole race server: one POST in, one JSON answer out. */
export async function handleRace(request: Request, store: RoomStore, clock: () => number = Date.now): Promise<Response> {
  const reply = (body: RaceResponse, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
  const refuse = (error: RaceErrorCode) => reply({ ok: false, error }, STATUS[error])

  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })
  const text = await request.text()
  const parsed = text.length <= MAX_BODY_LENGTH ? parseRequest(text) : null
  if (!parsed) return refuse('bad-request')
  try {
    return reply(await answer(parsed, store, clock))
  } catch (error) {
    if (error instanceof RaceError) return refuse(error.code)
    throw error
  }
}
