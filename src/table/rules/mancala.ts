import { isIndex, leaders, type TableRules } from './types.ts'

export const PITS = 6
/** Where a player's captured seeds go: the cup after their six pits. */
export const storeOf = (seat: number) => seat * (PITS + 1) + PITS
/** A pit's place on the board, which runs around it: a player's pits and store, then the other's. */
export const pitOf = (seat: number, pit: number) => seat * (PITS + 1) + pit

export interface MancalaState {
  cups: number[]
  turn: number
  last: { seat: number; pit: number; captured: number; again: boolean } | null
}

const sideSum = (cups: readonly number[], seat: number) =>
  cups.slice(pitOf(seat, 0), storeOf(seat)).reduce((sum, seeds) => sum + seeds, 0)

export const mancala: TableRules<MancalaState, MancalaState> = {
  players: [2, 2],
  levels: ['4', '3'],
  deal(_players, level) {
    const side = [...Array<number>(PITS).fill(Number(level)), 0]
    return { cups: [...side, ...side], turn: 0, last: null }
  },
  turns: (state) => [state.turn],
  play(state, seat, pit) {
    if (!isIndex(pit, PITS)) return null
    const cups = [...state.cups]
    let at = pitOf(seat, pit)
    let seeds = cups[at]
    if (!seeds) return null
    cups[at] = 0
    while (seeds > 0) {
      at = (at + 1) % cups.length
      // Everyone skips the other's store.
      if (at === storeOf(1 - seat)) continue
      cups[at]++
      seeds--
    }
    let captured = 0
    const across = 2 * PITS - at
    if (at >= pitOf(seat, 0) && at < storeOf(seat) && cups[at] === 1 && cups[across] > 0) {
      captured = cups[across] + 1
      cups[storeOf(seat)] += captured
      cups[at] = cups[across] = 0
    }
    // Once a side is empty, the other player keeps what is left on theirs.
    if (!sideSum(cups, 0) || !sideSum(cups, 1)) {
      for (const side of [0, 1]) {
        cups[storeOf(side)] += sideSum(cups, side)
        cups.fill(0, pitOf(side, 0), storeOf(side))
      }
    }
    const again = at === storeOf(seat)
    return { cups, turn: again ? seat : 1 - seat, last: { seat, pit, captured, again } }
  },
  winners({ cups }) {
    if (sideSum(cups, 0) + sideSum(cups, 1) > 0) return null
    return leaders([cups[storeOf(0)], cups[storeOf(1)]], [false, false])
  },
  view: (state) => state,
}
