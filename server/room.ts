import {
  COUNTDOWN_MS,
  isDecided,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MIN_RACERS,
  type MatchView,
  type RaceErrorCode,
  type RaceReport,
  type RacerView,
  type RoomSummary,
  type RoomView,
  type RoundView,
  type SeatView,
} from '../src/race/protocol.ts'
import { tableRules } from '../src/table/rules/index.ts'
import { NOBODY, type TableMove, type TableRules } from '../src/table/rules/types.ts'
import { CODE_WORDS } from './words.ts'

/** A player is shown as away after this long without a sync, and dropped after the second. */
export const AWAY_AFTER_MS = 25_000
export const DROP_AFTER_MS = 120_000
/** Syncs that change nothing else still note the player's presence this often. */
const PRESENCE_EVERY_MS = 10_000
/**
 * Rooms where everyone has been silent for this long are left out of the list. Browsers let
 * background tabs speak up only once a minute, so it has to be longer than that.
 */
const LISTED_FOR_MS = 75_000
/** Nobody has been in the room for this long: it can be deleted. */
export const ROOM_EXPIRES_MS = 60 * 60_000

interface Player {
  id: string
  /** Proves who is asking. Never sent to anyone but the player. */
  token: string
  name: string
  wins: number
  ready: boolean
  seenAt: number
  /** The number of the last game they were part of, so that everyone gets their turn. */
  playedAt?: number
}

interface Match {
  number: number
  game: string
  level: string
  seats: (SeatView & { moves: number })[]
  winners: number[] | null
  /** The whole state, secrets included; players get the rules' view of it. */
  state: unknown
}

export interface Room {
  code: string
  hostId: string
  game: string
  level: string
  /** Missing in rooms from before there were rooms for two. */
  maxPlayers?: number
  players: Player[]
  round: RoundView | null
  /** Missing in rooms from before there were games against each other. */
  match?: Match | null
  roundsPlayed: number
  updatedAt: number
}

/** A request the rules don't allow; the player gets to see why. */
export class RaceError extends Error {
  readonly code: RaceErrorCode
  constructor(code: RaceErrorCode) {
    super(code)
    this.code = code
  }
}

const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32

const randomInteger = (below: number) => Math.floor(random() * below)

export const randomCode = () => CODE_WORDS[randomInteger(CODE_WORDS.length)]

function cleanName(name: string): string {
  const tidy = name
    // Control characters and the invisible ones that reverse the text around them.
    .replace(/[\p{Cc}\s\u202a-\u202e\u2066-\u2069]+/gu, ' ')
    .trim()
  return [...tidy].slice(0, MAX_NAME_LENGTH).join('').trim() || 'Player'
}

/** Two players called Ana become "Ana" and "Ana 2". */
function uniqueName(name: string, taken: readonly string[]): string {
  const base = cleanName(name)
  let unique = base
  for (let n = 2; taken.includes(unique); n++) unique = `${[...base].slice(0, MAX_NAME_LENGTH - 2).join('').trim()} ${n}`
  return unique
}

const newPlayer = (name: string, now: number): Player => ({
  id: crypto.randomUUID().slice(0, 8),
  token: crypto.randomUUID(),
  name,
  wins: 0,
  ready: false,
  seenAt: now,
})

/** How many players fit into the room. */
const capacity = (room: Room) => room.maxPlayers ?? MAX_PLAYERS

export function createRoom(code: string, name: string, game: string, level: string, maxPlayers: number, now: number) {
  const host = newPlayer(cleanName(name), now)
  const room: Room = {
    code,
    hostId: host.id,
    game,
    level,
    maxPlayers,
    players: [host],
    round: null,
    match: null,
    roundsPlayed: 0,
    updatedAt: now,
  }
  return { room, player: host }
}

export function playerOf(room: Room, token: string): Player {
  const player = room.players.find((candidate) => candidate.token === token)
  if (!player) throw new RaceError('not-in-room')
  return player
}

function requireHost(room: Room, token: string): void {
  if (playerOf(room, token).id !== room.hostId) throw new RaceError('not-host')
}

const rulesOf = (match: Match): TableRules => {
  const rules = tableRules(match.game)
  if (!rules) throw new RaceError('bad-request')
  return rules
}

/** Ends the match if that decided it: by its rules, or because too few are left. */
function settleMatch(room: Room, match: Match): Room {
  const rules = rulesOf(match)
  const left = match.seats.flatMap((seat, i) => (seat.out ? [] : [i]))
  // A team goes on for as long as its game can do without those who left.
  const isShort = rules.team ? left.length < (rules.withdraw ? 1 : match.seats.length) : left.length <= 1
  const winners = isShort ? (rules.team ? [] : left) : rules.winners(match.state)
  // Being level with someone is no win, unless they are on the same side.
  const won = winners && (rules.team || winners.length === 1) ? winners.map((seat) => match.seats[seat]) : []
  return {
    ...room,
    match: { ...match, winners },
    players: room.players.map((player) => {
      const seat = won.find((other) => other.id === player.id)
      return seat && !seat.out ? { ...player, wins: player.wins + 1 } : player
    }),
  }
}

function leaveMatch(room: Room, id: string): Room {
  const { match } = room
  const seat = match?.seats.findIndex((other) => other.id === id) ?? NOBODY
  if (!match || match.winners || seat === NOBODY || match.seats[seat].out) return room
  const seats = match.seats.with(seat, { ...match.seats[seat], out: true })
  const rules = rulesOf(match)
  const left = seats.filter((other) => !other.out).length
  const state = left > 1 && rules.withdraw ? rules.withdraw(match.state, seat) : match.state
  return settleMatch(room, { ...match, seats, state })
}

/** Ends the round if that settled it: the first to solve wins, or else the last one still racing. */
function settle(room: Room): Room {
  const { round } = room
  if (!round || round.winnerId) return room
  const solved = round.racers.find((racer) => racer.finishedMs !== null)
  const racing = round.racers.filter((racer) => !racer.out)
  const winner = solved ?? (racing.length === 1 ? racing[0] : undefined)
  if (!winner) return room
  return {
    ...room,
    round: { ...round, winnerId: winner.id },
    players: room.players.map((player) => (player.id === winner.id ? { ...player, wins: player.wins + 1 } : player)),
  }
}

function updateRacer(room: Room, id: string, change: (racer: RacerView) => RacerView): Room {
  if (!room.round) return room
  let changed = false
  const racers = room.round.racers.map((racer) => {
    if (racer.id !== id) return racer
    const next = change(racer)
    changed ||= next !== racer
    return next
  })
  return changed ? settle({ ...room, round: { ...room.round, racers } }) : room
}

const dropOut = (racer: RacerView): RacerView => (racer.out || racer.finishedMs !== null ? racer : { ...racer, out: true })

function removePlayer(room: Room, id: string): Room {
  const players = room.players.filter((player) => player.id !== id)
  // The longest-standing player takes over from a host who left.
  const hostId = room.hostId === id ? (players[0]?.id ?? '') : room.hostId
  return leaveMatch(updateRacer({ ...room, players, hostId }, id, dropOut), id)
}

/** Drops players who have been silent for too long, though not the one who is speaking up now. */
export function dropSilent(room: Room, now: number, speaker?: string): Room {
  return room.players
    .filter((player) => now - player.seenAt > DROP_AFTER_MS && player.token !== speaker)
    .reduce((next, player) => removePlayer(next, player.id), room)
}

export function join(room: Room, name: string, now: number) {
  if (room.players.length >= capacity(room)) throw new RaceError('room-full')
  const player = newPlayer(uniqueName(name, room.players.map((other) => other.name)), now)
  const hostId = room.players.length ? room.hostId : player.id
  return { room: { ...room, hostId, players: [...room.players, player] }, player }
}

export const leave = (room: Room, token: string): Room => removePlayer(room, playerOf(room, token).id)

/** Notes that a player is still there and how far they are. Returns the same room if that is no news. */
export function sync(room: Room, token: string, report: RaceReport | undefined, now: number): Room {
  const player = playerOf(room, token)
  let next = room
  if (now - player.seenAt >= PRESENCE_EVERY_MS) {
    next = { ...room, players: room.players.map((other) => (other === player ? { ...other, seenAt: now } : other)) }
  }
  const { round } = room
  if (!report || !round || report.round !== round.number || now < round.startAt) return next
  return updateRacer(next, player.id, (racer) => {
    if (racer.out || racer.finishedMs !== null) return racer
    if (report.outcome === 'solved') {
      // Reports that arrive together may be written down in either order; times follow that order,
      // so whoever was declared the winner also has the best time.
      const latest = Math.max(...round.racers.map((other) => other.finishedMs ?? -1))
      return { ...racer, progress: 1, finishedMs: Math.max(now - round.startAt, latest + 1) }
    }
    const progress = Math.min(1, Math.max(0, report.progress))
    if (report.outcome === 'out') return { ...racer, progress, out: true }
    return progress === racer.progress ? racer : { ...racer, progress }
  })
}

const isRacing = (room: Room) => room.round !== null && !isDecided(room.round)

const isRunning = (room: Room) => isRacing(room) || (!!room.match && room.match.winners === null)

const withNobodyReady = (players: Player[]) => players.map((player) => ({ ...player, ready: false }))

/** The host needn't say so: they are the one who starts. */
const isReady = (room: Room, player: Player) => player.id === room.hostId || player.ready

export function setReady(room: Room, token: string, ready: boolean): Room {
  const player = playerOf(room, token)
  if (player.ready === ready) return room
  return { ...room, players: room.players.map((other) => (other === player ? { ...other, ready } : other)) }
}

export function setup(room: Room, token: string, game: string, level: string): Room {
  requireHost(room, token)
  if (game === room.game && level === room.level) return room
  // Whoever was ready was ready for something else.
  return { ...room, game, level, players: withNobodyReady(room.players) }
}

export function start(room: Room, token: string, now: number): Room {
  requireHost(room, token)
  if (isRunning(room)) throw new RaceError('round-running')
  if (room.players.length < MIN_RACERS) throw new RaceError('too-few-players')
  // Whoever isn't ready sits this one out, so nobody can hold up the room.
  const ready = room.players.filter((player) => isReady(room, player))
  if (ready.length < MIN_RACERS) throw new RaceError('nobody-ready')
  const number = room.roundsPlayed + 1
  const rules = tableRules(room.game)
  // If more are ready than can play, those who have waited longest go first.
  const racers = rules
    ? ready.toSorted((a, b) => (a.playedAt ?? 0) - (b.playedAt ?? 0)).slice(0, rules.players[1])
    : ready
  if (rules && racers.length < rules.players[0]) throw new RaceError('nobody-ready')
  const players = withNobodyReady(room.players).map((player) =>
    racers.some((racer) => racer.id === player.id) ? { ...player, playedAt: number } : player,
  )
  if (rules) {
    const level = rules.levels.includes(room.level) ? room.level : rules.levels[0]
    // Another player opens every time.
    const first = (number - 1) % racers.length
    const seated = [...racers.slice(first), ...racers.slice(0, first)]
    return {
      ...room,
      players,
      roundsPlayed: number,
      round: null,
      match: {
        number,
        game: room.game,
        level,
        seats: seated.map(({ id, name }) => ({ id, name, out: false, moves: 0 })),
        winners: null,
        state: rules.deal(seated.length, level, random),
      },
    }
  }
  return {
    ...room,
    players,
    roundsPlayed: number,
    match: null,
    round: {
      number,
      game: room.game,
      level: room.level,
      seed: randomInteger(2 ** 32),
      startAt: now + COUNTDOWN_MS,
      racers: racers.map(({ id, name }) => ({ id, name, progress: 0, finishedMs: null, out: false })),
      winnerId: null,
    },
  }
}

/** A move in the match that is on. Returns the same room if that move was made already. */
export function play(room: Room, token: string, number: number, turn: number, move: TableMove): Room {
  const { id } = playerOf(room, token)
  const { match } = room
  // Too late: the player will see what happened instead.
  if (!match || match.number !== number || match.winners) return room
  const seat = match.seats.findIndex((other) => other.id === id)
  if (seat === NOBODY || match.seats[seat].out) throw new RaceError('bad-move')
  const { moves } = match.seats[seat]
  if (moves !== turn) return room
  const rules = rulesOf(match)
  const state = rules.turns(match.state).includes(seat) ? rules.play(match.state, seat, move, random) : null
  if (state === null) throw new RaceError('bad-move')
  return settleMatch(room, { ...match, state, seats: match.seats.with(seat, { ...match.seats[seat], moves: moves + 1 }) })
}

export function resign(room: Room, token: string, number: number): Room {
  const { id } = playerOf(room, token)
  return room.match?.number === number ? leaveMatch(room, id) : room
}

/**
 * Takes everyone back to the lobby, to pick another game. A match can be cut short that way, since
 * a single player who wandered off would hold it up for good; nobody holds up a race.
 */
export function backToLobby(room: Room, token: string): Room {
  requireHost(room, token)
  if (isRacing(room)) throw new RaceError('round-running')
  return { ...room, round: null, match: null }
}

export const isExpired = (room: Room, now: number) => now - room.updatedAt > ROOM_EXPIRES_MS

/** The room as anyone may see it in the list, or null if nobody seems to be there any more. */
export function summarize(room: Room, now: number): RoomSummary | null {
  if (!room.players.some((player) => now - player.seenAt <= LISTED_FOR_MS)) return null
  const { code, game, level, players } = dropSilent(room, now)
  const host = players.find((player) => player.id === room.hostId) ?? players[0]
  return {
    code,
    host: host.name,
    game,
    level,
    players: players.length,
    maxPlayers: capacity(room),
    racing: isRunning(room),
  }
}

function viewMatch(match: Match, playerId: string): MatchView {
  const { number, game, level, seats, winners, state } = match
  const rules = rulesOf(match)
  const you = seats.findIndex((seat) => seat.id === playerId)
  return {
    number,
    game,
    level,
    seats: seats.map(({ id, name, out }) => ({ id, name, out })),
    you,
    moves: seats[you]?.moves ?? 0,
    turns: winners ? [] : rules.turns(state),
    winners,
    state: rules.view(state, you, winners !== null),
  }
}

/** The room as one player may see it: without anyone's token, or what the game keeps from them. */
export function viewFor(room: Room, player: Pick<Player, 'id'>, now: number): RoomView {
  const { code, hostId, game, level, round } = room
  return {
    code,
    you: player.id,
    hostId,
    game,
    level,
    maxPlayers: capacity(room),
    players: room.players.map((other) => ({
      id: other.id,
      name: other.name,
      wins: other.wins,
      ready: isReady(room, other),
      away: now - other.seenAt > AWAY_AFTER_MS,
    })),
    round,
    match: room.match ? viewMatch(room.match, player.id) : null,
    now,
  }
}
