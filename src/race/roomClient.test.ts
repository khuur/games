import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handleRace } from '../../server/handler'
import { memoryStore, type RoomStore } from '../../server/store'
import { COUNTDOWN_MS, RACE_ENDPOINT, type RaceRequest, type RaceResponse } from './protocol'
import { RoomClient } from './roomClient'

let store: RoomStore
let online: boolean
const clients: (() => void)[] = []

const send = async (request: RaceRequest) => {
  if (!online) throw new TypeError('Failed to fetch')
  const response = await handleRace(
    new Request(`http://localhost${RACE_ENDPOINT}`, { method: 'POST', body: JSON.stringify(request) }),
    store,
  )
  return (await response.json()) as RaceResponse
}

/** A client that is being listened to, as when the app is open. */
function open() {
  const client = new RoomClient(send)
  clients.push(client.subscribe(() => {}))
  return client
}

const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' })
  store = memoryStore()
  online = true
})

afterEach(() => {
  clients.splice(0).forEach((close) => close())
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

/** Requests pass through a few promises, which fake timers only run when time moves. */
async function settled<T>(promise: Promise<T>): Promise<T> {
  await tick(300)
  return promise
}

async function twoPlayers() {
  const host = open()
  await settled(host.create('Ana', 'sudoku', 'easy', 8))
  const guest = open()
  await settled(guest.join(host.getSnapshot().room!.code, 'Bor'))
  await settled(guest.setReady(true))
  await tick(2500)
  return { host, guest }
}

describe('RoomClient', () => {
  it('sees others arrive and the race start', async () => {
    const { host, guest } = await twoPlayers()
    expect(host.getSnapshot().room!.players.map((player) => player.name)).toEqual(['Ana', 'Bor'])
    await settled(host.start())
    await tick(2500)
    const { round } = guest.getSnapshot().room!
    expect(round).toEqual(host.getSnapshot().room!.round)
    expect(round!.startAt).toBeGreaterThan(guest.now())
  })

  it('sends progress along, and a finish at once', async () => {
    const { host, guest } = await twoPlayers()
    await settled(host.start())
    await tick(COUNTDOWN_MS)
    guest.report({ round: 1, progress: 0.4, outcome: null })
    await tick(3500)
    expect(host.getSnapshot().room!.round!.racers[1].progress).toBe(0.4)
    guest.report({ round: 1, progress: 1, outcome: 'solved' })
    await tick(50)
    expect(guest.getSnapshot().room!.round!.winnerId).toBe(guest.getSnapshot().room!.you)
  })

  it('gets a finish through even if the connection drops just then', async () => {
    const { host, guest } = await twoPlayers()
    await settled(host.start())
    await tick(COUNTDOWN_MS)
    online = false
    guest.report({ round: 1, progress: 1, outcome: 'solved' })
    // The game carries on reporting; the outcome stands.
    guest.report({ round: 1, progress: 0.5, outcome: null })
    await tick(5000)
    expect(guest.getSnapshot().offline).toBe(true)
    online = true
    await tick(5000)
    expect(guest.getSnapshot().offline).toBe(false)
    expect(host.getSnapshot().room!.round!.winnerId).toBe(guest.getSnapshot().room!.you)
  })

  it('explains a wrong code, and leaves for good', async () => {
    const { host, guest } = await twoPlayers()
    const stranger = open()
    expect(await settled(stranger.join('ZZZ', 'X'))).toBe(false)
    expect(stranger.getSnapshot()).toMatchObject({ room: null, entering: false, error: expect.stringContaining('no room') })
    guest.leave()
    await tick(5000)
    expect(guest.getSnapshot()).toMatchObject({ room: null, error: null })
    expect(host.getSnapshot().room!.players).toHaveLength(1)
  })

  it('sends quick moves one after the other, and each counts', async () => {
    const { host, guest } = await twoPlayers()
    await settled(host.setup('sudoku-together', 'easy'))
    await settled(guest.setReady(true))
    await tick(2500)
    await settled(host.start())
    const { values } = host.getSnapshot().room!.match!.state as { values: number[] }
    const cell = values.indexOf(0)
    // Of nine digits, one is right; the wrong ones before it cost lives.
    await settled(Promise.all([1, 2, 3].map((digit) => host.move([cell, digit]))))
    expect(host.getSnapshot().room!.match!.moves).toBe(3)
  })
})
