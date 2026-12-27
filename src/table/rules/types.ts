/** A move as sent to the server: a cell, column or card, or a few numbers. Each game says what they mean. */
export type TableMove = number | number[]

/** Seats count from 0, in the order of play. This stands for nobody, and for people who only watch. */
export const NOBODY = -1

/**
 * The rules of a game played against each other. They run on the server, which keeps the state and
 * lets players see only what `view` gives them. States are plain JSON and are never changed in place.
 */
export interface TableRules<State = unknown, View = unknown> {
  /** The fewest and the most who can play. */
  players: readonly [number, number]
  /** Everyone plays on the same side: all of them win, or nobody does. */
  team?: boolean
  /** The first one stands in for a level the game doesn't know. */
  levels: readonly string[]
  deal(players: number, level: string, random: () => number): State
  /** The seats that may move now: usually one. */
  turns(state: State): number[]
  /** The state after a move by a seat whose turn it is, or null if the rules don't allow it. */
  play(state: State, seat: number, move: TableMove, random: () => number): State | null
  /** Who won (several if they are level, nobody if a team lost), or null while the game goes on. */
  winners(state: State): number[] | null
  /** Someone left a game that goes on without them. Without this, a team's game ends, as does one for two. */
  withdraw?(state: State, seat: number): State
  /** What a seat may see of the state. Once the game is over there is nothing left to hide. */
  view(state: State, seat: number, over: boolean): View
}

/** The next seat after this one that is still playing. */
export function nextSeat(from: number, out: readonly boolean[]): number {
  for (let step = 1; step <= out.length; step++) {
    const seat = (from + step) % out.length
    if (!out[seat]) return seat
  }
  return from
}

/** The seats with the highest score among those still playing. */
export function leaders(scores: readonly number[], out: readonly boolean[]): number[] {
  const best = Math.max(...scores.filter((_, seat) => !out[seat]))
  return scores.flatMap((score, seat) => (score === best && !out[seat] ? [seat] : []))
}

export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** A whole number from 0 up to but not including `below`: a move that points at something. */
export const isIndex = (move: unknown, below: number): move is number =>
  Number.isInteger(move) && (move as number) >= 0 && (move as number) < below
