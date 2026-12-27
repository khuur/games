/**
 * What the browser and the server say to each other about race rooms. Both sides import this
 * file, so it must not import anything itself.
 */

export const RACE_ENDPOINT = '/.netlify/functions/race'

export const MIN_RACERS = 2
export const MAX_PLAYERS = 8
/** A room for one against one. */
export const DUEL_PLAYERS = 2
export const MAX_NAME_LENGTH = 16

/** From pressing Start to the first move. Long enough for every player's next sync to hear of it. */
export const COUNTDOWN_MS = 5000

/** Codes are words (see server/words.ts), so they are easy to pass on. */
export const MIN_CODE_LENGTH = 3
export const MAX_CODE_LENGTH = 6

/** A code as typed or pasted, tidied up: capitals, and nothing but letters. */
export const normalizeCode = (text: string): string =>
  text
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, MAX_CODE_LENGTH)

export type RaceRequest =
  /** `maxPlayers` is how many the room holds; MAX_PLAYERS if left out. */
  | { type: 'create'; name: string; game: string; level: string; maxPlayers?: number }
  | { type: 'join'; code: string; name: string }
  /** Asks for every open room, to pick one to join. */
  | { type: 'rooms' }
  /** Sent every second or two: says the player is still there, and how far along. */
  | { type: 'sync'; code: string; token: string; report?: RaceReport }
  /** A guest says they are ready for the next race, or takes it back. */
  | { type: 'ready'; code: string; token: string; ready: boolean }
  /** The rest is for the host only, except leaving. */
  | { type: 'setup'; code: string; token: string; game: string; level: string }
  | { type: 'start'; code: string; token: string }
  | { type: 'lobby'; code: string; token: string }
  | { type: 'leave'; code: string; token: string }

export interface RaceReport {
  /** The round this is about, so a late report never counts for the next one. */
  round: number
  /** How much of the puzzle is done, from 0 to 1. */
  progress: number
  /** Solved it, or dropped out (gave up, or lost for good). */
  outcome: 'solved' | 'out' | null
}

export type RaceErrorCode =
  | 'bad-request'
  | 'no-room'
  | 'not-in-room'
  | 'room-full'
  | 'not-host'
  | 'too-few-players'
  | 'nobody-ready'
  | 'round-running'
  | 'busy'

export interface PlayerView {
  id: string
  name: string
  wins: number
  /** Wants to be in the next race. The host always is: starting it is up to them. */
  ready: boolean
  /** Not heard from for a while: a closed tab, a locked phone or a lost connection. */
  away: boolean
}

export interface RacerView {
  id: string
  name: string
  progress: number
  /** Time from the start to the solution, by the server's clock. */
  finishedMs: number | null
  out: boolean
}

export interface RoundView {
  number: number
  game: string
  level: string
  /** Every player deals the same puzzle from this. */
  seed: number
  /** When the race starts, by the server's clock. */
  startAt: number
  racers: RacerView[]
  /** The first to solve it, or the last one still racing. */
  winnerId: string | null
}

export interface RoomView {
  code: string
  you: string
  hostId: string
  game: string
  level: string
  maxPlayers: number
  players: PlayerView[]
  round: RoundView | null
  /** The server's clock when it answered. */
  now: number
}

/** A room as it shows in the list of open rooms. */
export interface RoomSummary {
  code: string
  host: string
  game: string
  level: string
  players: number
  maxPlayers: number
  racing: boolean
}

/** Who will be in the next race if it starts now. */
export const readyPlayers = (room: Pick<RoomView, 'players'>) => room.players.filter((player) => player.ready)

/** Someone has won, or nobody is left racing, so the next round can start. */
export const isDecided = (round: Pick<RoundView, 'winnerId' | 'racers'>) =>
  round.winnerId !== null || round.racers.every((racer) => racer.out || racer.finishedMs !== null)

const rank = (racer: RacerView) => (racer.finishedMs !== null ? 0 : racer.out ? 2 : 1)

/** Below zero if `a` is ahead of `b`: finishers by time, then those still going by progress, then the rest. */
const compareRacers = (a: RacerView, b: RacerView) =>
  rank(a) - rank(b) || (a.finishedMs ?? 0) - (b.finishedMs ?? 0) || b.progress - a.progress

/** Racers from first to last. */
export const standings = (round: Pick<RoundView, 'racers'>): RacerView[] => round.racers.toSorted(compareRacers)

/** A racer's place, counting from 1. Racers who are level share it. */
export const placeOf = (racer: RacerView, round: Pick<RoundView, 'racers'>): number =>
  1 + round.racers.filter((other) => compareRacers(other, racer) < 0).length

export type RaceResponse =
  | { ok: true; room: RoomView; /** Only when creating or joining. */ token?: string }
  | { ok: true; room: null; /** Only when asked for. */ rooms?: RoomSummary[] }
  | { ok: false; error: RaceErrorCode }
