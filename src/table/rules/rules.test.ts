import { describe, expect, it } from 'vitest'
import { seededRandom } from '../../lib/random'
import { dotsAndBoxes, horizontal, vertical, type DotsState } from './dotsAndBoxes'
import { fourInARow, type FourState } from './fourInARow'
import { TABLE_RULES } from './index'
import { bidMove, isHigher, LIAR, liarsDice, type DiceView } from './liarsDice'
import { pairs, type PairsView } from './pairs'
import { flipsFor, reversi, type ReversiState } from './reversi'
import { fleetMove, isFleetPlaced, randomFleet, seaBattle, shipCells, type SeaView } from './seaBattle'
import { shuffled, type TableMove, type TableRules } from './types'

const random = seededRandom(7)

/** Plays the moves of whoever's turn it is, and insists that each is allowed. */
function playAll<State>(rules: TableRules<State, unknown>, state: State, moves: TableMove[]): State {
  for (const move of moves) {
    const next = rules.play(state, rules.turns(state)[0], move, random)
    if (next === null) throw new Error(`Not allowed: ${JSON.stringify(move)}`)
    state = next
  }
  return state
}

/** Moves worth trying in any position, as far as a player can tell from their view. */
const CANDIDATES: Record<string, (view: never) => TableMove[]> = {
  'four-in-a-row': (view: FourState) => Array.from({ length: view.columns }, (_, i) => i),
  reversi: (view: ReversiState) => view.cells.map((_, i) => i),
  'sea-battle': (view: SeaView) => [
    fleetMove(randomFleet(view.fleet, view.size, random)),
    ...Array.from({ length: view.size ** 2 }, (_, i) => i),
  ],
  'dots-and-boxes': (view: DotsState) => view.lines.map((_, i) => i),
  pairs: (view: PairsView) => view.cards.map((_, i) => i),
  'liars-dice': (view: DiceView) => {
    const total = view.counts.reduce((sum, count) => sum + count, 0)
    const bids = Array.from({ length: total * 6 }, (_, i) => bidMove(1 + Math.floor(i / 6), 1 + (i % 6)))
    return [LIAR, ...bids.filter(([count, face]) => isHigher(count, face, view.bid)).slice(0, 4)]
  },
}

describe('every game', () => {
  for (const [id, rules] of Object.entries(TABLE_RULES)) {
    const [fewest, most] = rules.players
    for (const level of rules.levels) {
      it(`${id} (${level}) always gets to an end, whatever is played`, () => {
        for (let players = fewest; players <= most; players++) {
          for (const leaving of rules.withdraw && players > 2 ? [false, true] : [false]) {
            let state = rules.deal(players, level, random)
            let moves = 0
            let gone = -1
            while (!rules.winners(state)) {
              const [seat] = rules.turns(state)
              expect(seat).not.toBe(gone)
              expect(rules.view(JSON.parse(JSON.stringify(state)), seat, false)).toEqual(rules.view(state, seat, false))
              const before = JSON.stringify(state)
              let next: unknown = null
              for (const move of shuffled(CANDIDATES[id](rules.view(state, seat, false) as never), random)) {
                next = rules.play(state, seat, move, random)
                if (next !== null) break
              }
              expect(JSON.stringify(state)).toBe(before)
              if (!next) throw new Error('Stuck')
              state = next
              if (++moves === 5 && leaving && !rules.winners(state)) {
                gone = rules.turns(state)[0]
                state = rules.withdraw!(state, gone)
              }
              expect(moves).toBeLessThan(5000)
            }
            expect(rules.winners(state)!.length).toBeGreaterThan(0)
            expect(rules.winners(state)).not.toContain(gone)
          }
        }
      })
    }
    it(`${id} refuses nonsense`, () => {
      const state = rules.deal(fewest, rules.levels[0], random)
      for (const move of [-1, 0.5, 100_000, [], [1], [1, 2, 3, 4, 5, 6], [0, 9]]) {
        expect(rules.play(state, rules.turns(state)[0], move, random)).toBeNull()
      }
    })
  }
})

describe('Four in a Row', () => {
  const start = () => fourInARow.deal(2, 'classic', random)
  it('is won by four in any direction', () => {
    const won = (moves: number[]) => fourInARow.winners(playAll(fourInARow, start(), moves))
    expect(won([0, 1, 0, 1, 0, 1])).toBeNull()
    expect(won([0, 1, 0, 1, 0, 1, 0])).toEqual([0])
    expect(won([6, 0, 6, 1, 5, 2, 5, 3])).toEqual([1])
    expect(won([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3])).toEqual([0])
    expect(won([6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3])).toEqual([0])
  })
  it('does not let a disc into a full column', () => {
    const state = playAll(fourInARow, start(), [0, 0, 0, 0, 0, 0])
    expect(fourInARow.play(state, 0, 0, random)).toBeNull()
  })
})

describe('Reversi', () => {
  it('turns over the discs in between, and only takes moves that do', () => {
    const state = reversi.deal(2, '8', random)
    const open = state.cells.flatMap((_, cell) => (flipsFor(state, 0, cell).length ? [cell] : []))
    expect(open).toEqual([19, 26, 37, 44])
    expect(reversi.play(state, 0, 0, random)).toBeNull()
    const next = reversi.play(state, 0, 19, random)!
    expect(next.cells.filter((owner) => owner === 0)).toHaveLength(4)
    expect(next).toMatchObject({ turn: 1, passed: null })
  })
  it('passes for a player who cannot move', () => {
    // 0 1 _ …, then a row in which only player 0 can go on.
    const cells = Array<number>(36).fill(-1)
    ;[cells[0], cells[1], cells[6], cells[7]] = [0, 1, 0, 1]
    const next = reversi.play({ size: 6, cells, turn: 0, last: null, passed: null }, 0, 2, random)!
    expect(next).toMatchObject({ turn: 0, passed: 1 })
    expect(reversi.winners(next)).toBeNull()
    expect(reversi.winners(reversi.play(next, 0, 8, random)!)).toEqual([0])
  })
})

describe('Sea Battle', () => {
  const place = () => {
    const fleets = [0, 1].map(() => randomFleet([5, 4, 3, 3, 2], 10, random))
    return { fleets, state: playAll(seaBattle, seaBattle.deal(2, 'classic', random), fleets.map(fleetMove)) }
  }
  it('takes no ships that touch or stick out', () => {
    expect(isFleetPlaced([{ cell: 0, length: 3, down: false }, { cell: 13, length: 2, down: false }], 10)).toBe(false)
    expect(isFleetPlaced([{ cell: 0, length: 3, down: false }, { cell: 14, length: 2, down: false }], 10)).toBe(true)
    expect(shipCells({ cell: 8, length: 3, down: false }, 10)).toBeNull()
    expect(shipCells({ cell: 80, length: 3, down: true }, 10)).toBeNull()
  })
  it('gives another shot for a hit, and clears the water around a sunken ship', () => {
    const { fleets, state } = place()
    const destroyer = fleets[1][4]
    const [first, second] = shipCells(destroyer, 10)!
    const hit = seaBattle.play(state, 0, first, random)!
    expect(seaBattle.turns(hit)).toEqual([0])
    expect(seaBattle.play(hit, 0, first, random)).toBeNull()
    const sunk = seaBattle.view(seaBattle.play(hit, 0, second, random)!, 0, false)
    expect(sunk.seas[1].ships).toEqual([destroyer])
    expect(sunk.seas[1].misses.length).toBeGreaterThanOrEqual(4)
  })
  it('never tells where ships are before they sink', () => {
    const { fleets, state } = place()
    expect(seaBattle.view(state, 0, false).seas.map((sea) => sea.ships)).toEqual([fleets[0], []])
    expect(seaBattle.view(state, -1, false).seas.map((sea) => sea.ships)).toEqual([[], []])
    expect(seaBattle.view(state, 0, true).seas[1].ships).toEqual(fleets[1])
  })
})

describe('Dots and Boxes', () => {
  it('gives a box and another line to whoever closes it', () => {
    const lines = [horizontal(4, 0, 0), vertical(4, 0, 0), vertical(4, 0, 1)]
    const state = playAll(dotsAndBoxes, dotsAndBoxes.deal(3, '4', random), lines)
    expect(state.turn).toBe(0)
    const closed = playAll(dotsAndBoxes, state, [horizontal(4, 1, 0)])
    expect(closed.turn).toBe(0)
    expect(closed.boxes[0]).toBe(0)
    expect(dotsAndBoxes.play(closed, 0, lines[0], random)).toBeNull()
  })
})

describe('Pairs', () => {
  it('shows only the cards that are up, and gives a pair another turn', () => {
    const state = pairs.deal(2, '16', random)
    const partner = state.cards.lastIndexOf(state.cards[0])
    const other = state.cards.findIndex((picture) => picture !== state.cards[0])
    expect(pairs.view(state, 0, false).cards.every((picture) => picture === null)).toBe(true)
    const found = playAll(pairs, state, [0, partner])
    expect(found).toMatchObject({ turn: 0, missed: [] })
    expect(pairs.view(found, 1, false).cards.filter((picture) => picture !== null)).toHaveLength(2)
    const missed = playAll(pairs, state, [0, other])
    expect(missed).toMatchObject({ turn: 1, missed: [0, other], open: null })
    expect(pairs.play(playAll(pairs, state, [0]), 0, 0, random)).toBeNull()
  })
})

describe("Liar's Dice", () => {
  const table = (dice: number[][]) => ({ ...liarsDice.deal(dice.length, '3', random), dice })
  it('only takes higher bids', () => {
    const state = playAll(liarsDice, table([[1, 2, 3], [4, 5, 6]]), [bidMove(2, 4)])
    for (const [count, face] of [[2, 4], [2, 3], [1, 6], [7, 1]]) {
      expect(liarsDice.play(state, 1, bidMove(count, face), random)).toBeNull()
    }
    expect(liarsDice.play(state, 1, bidMove(2, 5), random)).not.toBeNull()
    expect(liarsDice.play(state, 1, bidMove(3, 1), random)).not.toBeNull()
  })
  it('takes a die from the liar, or from whoever was wrong to doubt them', () => {
    const dice = [[1, 4, 4], [4, 5, 6]]
    const honest = playAll(liarsDice, table(dice), [bidMove(3, 4), LIAR])
    expect(honest.showdown).toMatchObject({ caller: 1, loser: 1, count: 3, dice })
    expect(honest.dice.map((own) => own.length)).toEqual([3, 2])
    expect(honest).toMatchObject({ turn: 1, bid: null })
    expect(playAll(liarsDice, table(dice), [bidMove(4, 4), LIAR]).showdown!.loser).toBe(0)
  })
  it('keeps the dice of the others hidden', () => {
    const state = table([[1, 1, 1], [6, 6, 6]])
    expect(JSON.stringify(liarsDice.view(state, 0, false))).not.toContain('[6,6,6]')
    expect(liarsDice.view(state, -1, false).own).toEqual([])
  })
})
