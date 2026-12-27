/**
 * What the browser and the server say to each other about race rooms. Both sides import this
 * file, so it must not import anything itself.
 */

export const RACE_ENDPOINT = '/.netlify/functions/race'

export const MIN_RACERS = 2
export const MAX_PLAYERS = 8
export const MAX_NAME_LENGTH = 16

/** From pressing Start to the first move. Long enough for every player's next sync to hear of it. */
export const COUNTDOWN_MS = 5000

export const CODE_LENGTH = 5
/** No vowels (so codes never spell anything) and nothing that looks like another character. */
export const CODE_ALPHABET = 'BCDFGHJKMNPQRSTVWXYZ'

/** A code as typed or pasted, tidied up: capitals, without spaces, dashes or impossible characters. */
export function normalizeCode(text: string): string {
  return [...text.toUpperCase()]
    .filter((letter) => CODE_ALPHABET.includes(letter))
    .join('')
    .slice(0, CODE_LENGTH)
}

export type RaceRequest =
  | { type: 'create'; name: string; game: string; level: string }
  | { type: 'join'; code: string; name: string }
  /** Sent every second or two: says the player is still there, and how far along. */
  | { type: 'sync'; code: string; token: string; report?: RaceReport }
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
  | 'round-running'
  | 'busy'

export interface PlayerView {
  id: string
  name: string
  wins: number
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
  players: PlayerView[]
  round: RoundView | null
  /** The server's clock when it answered. */
  now: number
}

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
  | { ok: true; room: null }
  | { ok: false; error: RaceErrorCode }
