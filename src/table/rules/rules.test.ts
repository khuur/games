import { describe, expect, it } from 'vitest'
import { seededRandom } from '../../lib/random'
import { checkers, checkersSteps, piecesOf, type CheckersState } from './checkers'
import { dotsAndBoxes, horizontal, vertical, type DotsState } from './dotsAndBoxes'
import { DISCARD, COLOUR_CLUE, fireworks, PLAY, RANK_CLUE, scoreOf, type FireworksView } from './fireworks'
import { fourInARow, type FourState } from './fourInARow'
import { TABLE_RULES } from './index'
import { bidMove, isHigher, LIAR, liarsDice, type DiceView } from './liarsDice'
import { mancala } from './mancala'
import { FLAG, HIDDEN, MINE, MINE_LIVES, minesTogether, OPEN, type MinesView } from './minesTogether'
import { inMill, menOf, MILLS, morris, morrisTargets, neighboursOf, type MorrisState } from './morris'
import { pairs, type PairsView } from './pairs'
import { flipsFor, reversi, type ReversiState } from './reversi'
import { fleetMove, isFleetPlaced, randomFleet, seaBattle, shipCells, type SeaView } from './seaBattle'
import { SUDOKU_LIVES, sudokuTogether } from './sudokuTogether'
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
  checkers: (view: CheckersState) => checkersSteps(view).map(({ from, to }) => [from, to]),
  morris: (view: MorrisState) =>
    view.points.flatMap((_, from) => [from, ...morrisTargets(view, from).map((to) => [from, to])]),
  mancala: () => [0, 1, 2, 3, 4, 5],
  'mines-together': (view: MinesView) => view.cells.map((_, cell) => [OPEN, cell]),
  'sudoku-together': () => Array.from({ length: 81 * 9 }, (_, i) => [Math.floor(i / 9), 1 + (i % 9)]),
  fireworks: (view: FireworksView) => {
    const indices = [0, 1, 2, 3, 4]
    return [
      ...indices.flatMap((i) => [[PLAY, i], [DISCARD, i]]),
      ...view.hands.flatMap((_, to) => indices.flatMap((i) => [[COLOUR_CLUE, to, i], [RANK_CLUE, to, i + 1]])),
    ]
  },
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
          for (const leaving of rules.withdraw && !rules.team && players > 2 ? [false, true] : [false]) {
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
            // Only a team can lose with nobody winning.
            if (rules.team) expect([0, players]).toContain(rules.winners(state)!.length)
            else expect(rules.winners(state)!.length).toBeGreaterThan(0)
            expect(rules.winners(state)).not.toContain(gone)
          }
        }
      })
    }
    it(`${id} refuses nonsense`, () => {
      const state = rules.deal(fewest, rules.levels[0], random)
      for (const move of [-1, 0.5, 100_000, [], [1], [1, 2, 3, 4, 5, 6], [0, 99]]) {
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

describe('Checkers', () => {
  it('knows every move: the number of games of a few moves is the published one', () => {
    /** Games of so many turns from here; a chain of captures is one turn. */
    const count = (state: CheckersState, turns: number): number =>
      turns === 0
        ? 1
        : checkersSteps(state).reduce((sum, { from, to }) => {
            const next = checkers.play(state, state.turn, [from, to], random)!
            return sum + count(next, next.chain === null ? turns - 1 : turns)
          }, 0)
    const start = checkers.deal(2, 'classic', random)
    expect([1, 2, 3, 4, 5, 6].map((turns) => count(start, turns))).toEqual([7, 49, 302, 1469, 7361, 36768])
  })
  const board = (pieces: Record<number, number>, flying = false): CheckersState => {
    const cells = Array<number>(64).fill(-1)
    for (const [cell, piece] of Object.entries(pieces)) cells[Number(cell)] = piece
    return { cells, flying, turn: 0, chain: null, last: null, quiet: 0 }
  }
  it('makes a player capture, and go on with the same piece', () => {
    const state = board({ 42: 0, 33: 1, 17: 1, 62: 0, 7: 1 })
    expect(checkersSteps(state)).toEqual([{ from: 42, to: 24, taken: 33 }])
    const next = checkers.play(state, 0, [42, 24], random)!
    expect(next).toMatchObject({ turn: 0, chain: 24 })
    expect(checkers.play(next, 0, [62, 53], random)).toBeNull()
    const last = checkers.play(next, 0, [24, 10], random)!
    expect(last).toMatchObject({ turn: 1, chain: null })
    expect(piecesOf(last.cells, 1)).toBe(1)
  })
  it('crowns men, and lets kings fly only if agreed', () => {
    const crowned = checkers.play(board({ 10: 0, 63: 1 }), 0, [10, 1], random)!
    expect(crowned.cells[1]).toBe(2)
    expect(checkersSteps(board({ 28: 2 }))).toHaveLength(4)
    expect(checkersSteps(board({ 28: 2 }, true))).toHaveLength(13)
    const captures = checkersSteps(board({ 56: 2, 35: 1 }, true))
    expect(captures.map(({ to }) => to)).toEqual([28, 21, 14, 7])
  })
  it('is lost without a move', () => {
    expect(checkers.winners({ ...board({ 10: 0 }), turn: 1 })).toEqual([0])
  })
})

describe("Nine Men's Morris", () => {
  it('has 16 mills and 32 connections', () => {
    expect(MILLS).toHaveLength(16)
    const links = Array.from({ length: 24 }, (_, point) => neighboursOf(point))
    expect(links.flat()).toHaveLength(64)
    links.forEach((others, point) => others.forEach((other) => expect(links[other]).toContain(point)))
  })
  it('lets a mill take a man, but not out of a mill while there are others', () => {
    // Player 1 closes a mill as well, later, and then only the loose man may go.
    const closed = playAll(morris, morris.deal(2, 'flying', random), [0, 8, 1, 9, 2])
    expect(closed).toMatchObject({ taking: true, turn: 0 })
    expect(morris.play(closed, 0, 0, random)).toBeNull()
    const taken = morris.play(closed, 0, 8, random)!
    expect(taken).toMatchObject({ taking: false, turn: 1 })
    expect(menOf(taken, 1)).toBe(8)
    const points = Array<number>(24).fill(-1)
    for (const point of [8, 9, 10, 20]) points[point] = 1
    const state = { ...closed, points }
    expect(inMill(points, 8)).toBe(true)
    expect(morris.play(state, 0, 8, random)).toBeNull()
    expect(morris.play(state, 0, 20, random)).not.toBeNull()
  })
  it('lets the last three fly, and ends with two', () => {
    const points = Array<number>(24).fill(-1)
    for (const point of [0, 4, 12]) points[point] = 0
    for (const point of [2, 6, 10, 14]) points[point] = 1
    const state = { ...morris.deal(2, 'flying', random), points, hands: [0, 0] }
    expect(morrisTargets(state, 0)).toHaveLength(17)
    expect(morrisTargets({ ...state, flying: false }, 0)).toEqual([1, 7])
    expect(morris.winners(state)).toBeNull()
    expect(morris.winners({ ...state, points: points.with(0, -1) })).toEqual([1])
  })
})

describe('Mancala', () => {
  const start = () => mancala.deal(2, '4', random)
  it('gives another turn for ending in the store', () => {
    expect(mancala.play(start(), 0, 2, random)).toMatchObject({ turn: 0, last: { again: true } })
    expect(mancala.play(start(), 0, 0, random)).toMatchObject({ turn: 1, last: { again: false } })
  })
  it('captures across from an empty pit, and skips the other store', () => {
    const cups = [1, 0, 0, 0, 0, 9, 0, 0, 0, 0, 0, 5, 1, 0]
    const captured = mancala.play({ ...start(), cups }, 0, 0, random)!
    expect(captured.last!.captured).toBe(6)
    expect([captured.cups[1], captured.cups[11], captured.cups[6]]).toEqual([0, 0, 6])
    const nothing = mancala.play({ ...start(), cups: cups.with(11, 0) }, 0, 0, random)!
    expect(nothing.last!.captured).toBe(0)
    expect(nothing.cups[1]).toBe(1)
    const far = mancala.play({ ...start(), cups }, 0, 5, random)!
    expect(far.cups[13]).toBe(0)
  })
  it('keeps every seed until the end, and gives the rest to their owner', () => {
    const cups = [0, 0, 0, 0, 0, 1, 20, 3, 0, 0, 0, 0, 0, 24]
    const over = mancala.play({ ...start(), cups }, 0, 5, random)!
    expect([over.cups[6], over.cups[13]]).toEqual([21, 27])
    expect(mancala.winners(over)).toEqual([1])
  })
})

describe('Mines Together', () => {
  const deal = () => minesTogether.deal(2, 'easy', random)
  it('is won once everything safe is open, whoever opens it', () => {
    let state = deal()
    state.mines.forEach((mine, cell) => {
      if (!mine) state = minesTogether.play(state, cell % 2, [OPEN, cell], random)!
    })
    expect(minesTogether.winners(state)).toEqual([0, 1])
    expect(state.lives).toBe(MINE_LIVES)
  })
  it('costs a life per mine, and is lost without any', () => {
    let state = deal()
    const mines = state.mines.flatMap((mine, cell) => (mine ? [cell] : []))
    state = playAll(minesTogether, state, [[OPEN, mines[0]], [OPEN, mines[0]]])
    expect(state.lives).toBe(MINE_LIVES - 1)
    expect(minesTogether.winners(state)).toBeNull()
    state = playAll(minesTogether, state, [[OPEN, mines[1]], [OPEN, mines[2]]])
    expect(minesTogether.winners(state)).toEqual([])
  })
  it('keeps flagged cells shut, and does not tell where mines are', () => {
    const state = deal()
    const mine = state.mines.indexOf(true)
    const flagged = playAll(minesTogether, state, [[FLAG, mine], [OPEN, mine]])
    expect(flagged).toMatchObject({ lives: MINE_LIVES, hits: [] })
    const view = minesTogether.view(flagged, 0, false)
    expect(view.cells[mine]).toBe(HIDDEN)
    expect(view).not.toHaveProperty('open')
    expect(minesTogether.view(flagged, 0, true).cells[mine]).toBe(MINE)
  })
  it('opens around a number once its mines are marked', () => {
    const state = deal()
    const view = minesTogether.view(state, 0, false)
    const near = (cell: number) =>
      view.cells.flatMap((_, other) =>
        other !== cell && Math.abs((other % 9) - (cell % 9)) <= 1 && Math.abs(Math.floor(other / 9) - Math.floor(cell / 9)) <= 1 ? [other] : [],
      )
    const number = view.cells.findIndex((shown, cell) => shown > 0 && near(cell).some((other) => view.cells[other] === HIDDEN && !state.mines[other]))
    const flags = near(number).filter((cell) => state.mines[cell]).map((cell) => [FLAG, cell])
    const opened = playAll(minesTogether, state, [...flags, [OPEN, number]])
    expect(near(number).every((cell) => opened.open[cell] || state.mines[cell])).toBe(true)
    expect(opened.lives).toBe(MINE_LIVES)
  })
})

describe('Sudoku Together', () => {
  it('is won when full, and lost after too many mistakes', () => {
    const start = sudokuTogether.deal(3, 'easy', random)
    const { solution } = start
    expect(JSON.stringify(sudokuTogether.view(start, 0, false))).not.toContain(JSON.stringify(solution))
    expect(sudokuTogether.view(start, 0, false)).not.toHaveProperty('solution')
    const missing = start.values.flatMap((value, cell) => (value ? [] : [cell]))
    const full = playAll(sudokuTogether, start, missing.map((cell) => [cell, solution[cell]]))
    expect(sudokuTogether.winners(full)).toEqual([0, 1, 2])
    const cell = missing[0]
    const wrong = Array<TableMove>(SUDOKU_LIVES).fill([cell, (solution[cell] % 9) + 1])
    expect(sudokuTogether.winners(playAll(sudokuTogether, start, wrong.slice(1)))).toBeNull()
    expect(sudokuTogether.winners(playAll(sudokuTogether, start, wrong))).toEqual([])
    // Too late for a cell that someone else has filled.
    const filled = playAll(sudokuTogether, start, [[cell, solution[cell]]])
    expect(sudokuTogether.play(filled, 1, [cell, (solution[cell] % 9) + 1], random)).toEqual(filled)
  })
})

describe('Fireworks', () => {
  const deal = () => fireworks.deal(2, '15', random)
  it('has the right cards, and shows players all but their own', () => {
    const state = deal()
    const all = [...state.deck, ...state.hands.flat()]
    expect(all).toHaveLength(50)
    expect(new Set(all.map((card) => card.id)).size).toBe(50)
    for (const [rank, copies] of [[1, 3], [2, 2], [3, 2], [4, 2], [5, 1]]) {
      expect(all.filter((card) => card.colour === 0 && card.rank === rank)).toHaveLength(copies)
    }
    const { hands, deck } = fireworks.view(state, 0, false)
    expect(deck).toBe(40)
    expect(hands[0].every((card) => card.colour === null && card.rank === null)).toBe(true)
    expect(hands[1]).toEqual(state.hands[1])
    expect(fireworks.view(state, -1, false).hands.flat().every((card) => card.rank === null)).toBe(true)
  })
  it('narrows down what a hand can be with every clue', () => {
    const state = deal()
    const { rank } = state.hands[1][0]
    const told = fireworks.play(state, 0, [RANK_CLUE, 1, rank], random)!
    expect(told).toMatchObject({ clues: 7, turn: 1, last: { kind: 'clue', to: 1, rank } })
    for (const card of told.hands[1]) {
      if (card.rank === rank) expect(card.ranks).toBe(1 << (rank - 1))
      else expect(card.ranks & (1 << (rank - 1))).toBe(0)
    }
    const absent = [0, 1, 2, 3, 4].find((colour) => state.hands[1].every((card) => card.colour !== colour))
    if (absent !== undefined) expect(fireworks.play(state, 0, [COLOUR_CLUE, 1, absent], random)).toBeNull()
    expect(fireworks.play(state, 0, [RANK_CLUE, 0, state.hands[0][0].rank], random)).toBeNull()
  })
  it('builds the colours in order, and burns a fuse for anything else', () => {
    const state = deal()
    const [first, ...rest] = state.hands[0]
    const set = (rank: number, piles = state.piles) => ({
      ...state,
      piles,
      clues: 3,
      hands: [[{ ...first, colour: 2, rank }, ...rest], state.hands[1]],
    })
    expect(fireworks.play(set(1), 0, [PLAY, 0], random)).toMatchObject({ piles: [0, 0, 1, 0, 0], fuses: 3, clues: 3 })
    expect(fireworks.play(set(2), 0, [PLAY, 0], random)).toMatchObject({ piles: [0, 0, 0, 0, 0], fuses: 2 })
    expect(fireworks.play(set(5, [0, 0, 4, 0, 0]), 0, [PLAY, 0], random)).toMatchObject({ piles: [0, 0, 5, 0, 0], clues: 4 })
    expect(fireworks.play(set(1), 0, [DISCARD, 0], random)).toMatchObject({ clues: 4, discards: [{ colour: 2, rank: 1 }] })
    expect(fireworks.play(state, 0, [DISCARD, 0], random)).toBeNull()
  })
  it('ends at the goal, without fuses, or a turn each after the last card', () => {
    const state = { ...deal(), clues: 2 }
    expect(fireworks.winners({ ...state, piles: [5, 5, 5, 0, 0] })).toEqual([0, 1])
    expect(scoreOf([5, 5, 5, 0, 0])).toBe(15)
    expect(fireworks.winners({ ...state, fuses: 0 })).toEqual([])
    const last = playAll(fireworks, { ...state, deck: state.deck.slice(0, 1) }, [[DISCARD, 0]])
    expect(last).toMatchObject({ turnsLeft: 2 })
    expect(fireworks.winners(playAll(fireworks, last, [[DISCARD, 0]]))).toBeNull()
    expect(fireworks.winners(playAll(fireworks, last, [[DISCARD, 0], [DISCARD, 0]]))).toEqual([])
  })
})
