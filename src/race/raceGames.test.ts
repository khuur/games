import { describe, expect, it } from 'vitest'
import { GAMES } from '../games'
import { bridgesRace } from '../games/bridges/race'
import { calcudokuRace } from '../games/calcudoku/race'
import { codeBreakerRace } from '../games/code-breaker/race'
import { codeBreakerReducer } from '../games/code-breaker/gameState'
import { fifteenRace } from '../games/fifteen/race'
import { hanoiRace } from '../games/hanoi/race'
import { gameReducer } from '../games/hanoi/gameState'
import { solve as solveHanoi } from '../games/hanoi/hanoi'
import { lightsOutRace } from '../games/lights-out/race'
import { minesweeperRace } from '../games/minesweeper/race'
import { minesReducer } from '../games/minesweeper/gameState'
import { nonogramRace } from '../games/nonogram/race'
import { pegRace } from '../games/peg-solitaire/race'
import { queensRace } from '../games/queens/race'
import { skyscrapersRace } from '../games/skyscrapers/race'
import { slitherlinkRace } from '../games/slitherlink/race'
import { starBattleRace } from '../games/star-battle/race'
import { sudokuRace } from '../games/sudoku/race'
import { sudokuReducer } from '../games/sudoku/gameState'
import { takuzuRace } from '../games/takuzu/race'
import { waterSortRace } from '../games/water-sort/race'
import { seededRandom } from '../lib/random'
import { describeProgress } from './raceGame'
import type { RaceRules } from './rules'

interface AnyState {
  status: string
}

// Rules only ever get their own game's states back, so tests can treat them all alike.
const RULES = {
  hanoi: hanoiRace,
  'lights-out': lightsOutRace,
  fifteen: fifteenRace,
  'peg-solitaire': pegRace,
  'water-sort': waterSortRace,
  'code-breaker': codeBreakerRace,
  minesweeper: minesweeperRace,
  sudoku: sudokuRace,
  nonogram: nonogramRace,
  queens: queensRace,
  bridges: bridgesRace,
  takuzu: takuzuRace,
  skyscrapers: skyscrapersRace,
  calcudoku: calcudokuRace,
  'star-battle': starBattleRace,
  slitherlink: slitherlinkRace,
} as unknown as Record<string, RaceRules<AnyState>>

const levels = GAMES.flatMap((game) => game.raceLevels.map((level) => [game.id, level.id] as const))

describe('racing every game', () => {
  it.each(levels)('%s %s deals the same fresh puzzle from the same seed', (id, level) => {
    const rules = RULES[id]
    const first = rules.deal(level, seededRandom(2026))
    const second = rules.deal(level, seededRandom(2026))
    expect(second).toEqual(first)
    expect(first.status).toBe('ready')
    // What a reload brings back is the very same state.
    expect(JSON.parse(JSON.stringify(first))).toEqual(first)

    const { progress, outcome } = describeProgress(first, rules)
    expect(outcome).toBeNull()
    expect(progress).toBeGreaterThanOrEqual(0)
    expect(progress).toBeLessThan(0.9)
    expect(rules.slips?.(first) ?? 0).toBe(0)
  }, 30_000)

  it.each(GAMES)('explains in the lobby what a race changes about $title', ({ id, raceNote }) => {
    expect(Boolean(raceNote)).toBe(Boolean(RULES[id].slips ?? RULES[id].lossIsFinal))
  })

  it('refuses levels it does not know', () => {
    expect(() => RULES.sudoku.deal('impossible', seededRandom(1))).toThrow('Unknown level')
  })
})

describe('progress', () => {
  it('counts Hanoi disks once they are home for good', () => {
    let state = hanoiRace.deal('3', seededRandom(1))
    const seen = solveHanoi(state.towers).map((move) => {
      state = gameReducer(state, { type: 'move', move })
      return describeProgress(state, hanoiRace)
    })
    expect(seen.map(({ progress }) => Math.round(progress * 3))).toEqual([0, 0, 0, 1, 1, 2, 3])
    expect(seen.at(-1)).toEqual({ progress: 1, outcome: 'solved' })
  })

  it('counts right Sudoku digits, and wrong ones as slips', () => {
    const state = sudokuRace.deal('easy', seededRandom(1))
    const cell = state.givens.indexOf(0)
    const right = sudokuReducer(state, { type: 'enter', cell, digit: state.solution[cell] })
    const wrong = sudokuReducer(state, { type: 'enter', cell, digit: (state.solution[cell] % 9) + 1 })
    expect(sudokuRace.progress(right)).toBeGreaterThan(0)
    expect(sudokuRace.progress(wrong)).toBe(0)
    expect([sudokuRace.slips!(right), sudokuRace.slips!(wrong)]).toEqual([0, 1])
  })

  it('counts each mine once, also after taking it back', () => {
    const state = minesweeperRace.deal('easy', seededRandom(1))
    const hit = minesReducer(state, { type: 'open', cell: state.mines!.indexOf(true) })
    expect(hit.status).toBe('lost')
    expect(describeProgress(hit, minesweeperRace).outcome).toBeNull()
    expect(minesweeperRace.slips!(hit)).toBe(1)
    expect(minesweeperRace.slips!(minesReducer(hit, { type: 'take-back' }))).toBe(1)
  })

  it('puts a player who gives up on a code out of the race', () => {
    const state = codeBreakerRace.deal('classic', seededRandom(1))
    expect(describeProgress(codeBreakerReducer(state, { type: 'give-up' }), codeBreakerRace).outcome).toBe('out')
  })
})
