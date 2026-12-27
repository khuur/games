import { describe, expect, it } from 'vitest'
import { normalizeCode, placeOf, standings, type RacerView } from './protocol'

const racer = (id: string, change: Partial<RacerView> = {}): RacerView => ({ id, name: id, progress: 0, finishedMs: null, out: false, ...change })

describe('standings', () => {
  it('puts finishers first by time, then progress, then those who are out', () => {
    const racers = [
      racer('out', { progress: 0.9, out: true }),
      racer('slow', { progress: 0.1 }),
      racer('second', { progress: 1, finishedMs: 900 }),
      racer('fast', { progress: 0.8 }),
      racer('first', { progress: 1, finishedMs: 500 }),
    ]
    expect(standings({ racers }).map(({ id }) => id)).toEqual(['first', 'second', 'fast', 'slow', 'out'])
    expect(racers.map((one) => placeOf(one, { racers }))).toEqual([5, 4, 2, 3, 1])
  })

  it('shares a place between racers who are level', () => {
    const racers = [racer('a'), racer('b'), racer('c', { progress: 0.5 })]
    expect(racers.map((one) => placeOf(one, { racers }))).toEqual([2, 2, 1])
  })
})

it('tidies up codes as people type them', () => {
  expect(normalizeCode(' tiger! ')).toBe('TIGER')
  expect(normalizeCode('Ti-ger 2')).toBe('TIGER')
  expect(normalizeCode('elephants')).toHaveLength(6)
})
