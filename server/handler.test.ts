import { describe, expect, it } from 'vitest'
import { COUNTDOWN_MS, MAX_PLAYERS, RACE_ENDPOINT, type RaceErrorCode, type RaceRequest, type RoomSummary, type RoomView } from '../src/race/protocol.ts'
import { handleRace } from './handler.ts'
import { DROP_AFTER_MS, ROOM_EXPIRES_MS } from './room.ts'
import { memoryStore } from './store.ts'
import { CODE_WORDS } from './words.ts'

function newServer() {
  const store = memoryStore()
  const clock = { now: 1_000_000 }
  const send = async (body: unknown) => {
    const request = new Request(`http://localhost${RACE_ENDPOINT}`, { method: 'POST', body: JSON.stringify(body) })
    const response = await handleRace(request, store, () => clock.now)
    return { status: response.status, body: (await response.json()) as { ok: boolean; room: RoomView; token: string; error: RaceErrorCode } }
  }
  const ask = async (request: RaceRequest) => {
    const { body } = await send(request)
    if (!body.ok) throw new Error(body.error)
    return body
  }
  return { store, clock, send, ask }
}

/** A room with players named A, B, C… and helpers to speak for each. */
async function newRoom(count: number) {
  const server = newServer()
  const { ask, clock } = server
  const created = await ask({ type: 'create', name: 'A', game: 'sudoku', level: 'easy' })
  const { code } = created.room
  const players = [{ id: created.room.you, token: created.token }]
  for (let i = 1; i < count; i++) {
    const joined = await ask({ type: 'join', code, name: String.fromCharCode(65 + i) })
    players.push({ id: joined.room.you, token: joined.token })
  }
  const sync = (i: number, outcome: 'solved' | 'out' | null = null, progress = 0, round = 1) =>
    ask({ type: 'sync', code, token: players[i].token, report: { round, progress, outcome } }).then(({ room }) => room)
  const ready = (i: number, is = true) => ask({ type: 'ready', code, token: players[i].token, ready: is })
  const start = async () => {
    for (let i = 1; i < players.length; i++) await ready(i).catch(() => {})
    const { room } = await ask({ type: 'start', code, token: players[0].token })
    clock.now += COUNTDOWN_MS
    return room
  }
  return { ...server, code, players, sync, ready, start }
}

describe('rooms', () => {
  it('lets a friend join with the code, however it is typed', async () => {
    const { ask } = newServer()
    const { room } = await ask({ type: 'create', name: '  Ana ', game: 'queens', level: 'hard' })
    expect(CODE_WORDS).toContain(room.code)
    const typed = ` ${room.code.slice(0, 2).toLowerCase()}-${room.code.slice(2)}`
    const joined = await ask({ type: 'join', code: typed, name: 'Ana' })
    expect(joined.room.players.map((player) => player.name)).toEqual(['Ana', 'Ana 2'])
    expect(joined.room).toMatchObject({ hostId: room.you, game: 'queens', level: 'hard', round: null })
  })

  it("never shows anyone's token in the room", async () => {
    const { ask, code, players } = await newRoom(2)
    const { room } = await ask({ type: 'sync', code, token: players[1].token })
    for (const { token } of players) expect(JSON.stringify(room)).not.toContain(token)
  })

  it('refuses unknown codes, strangers, full rooms and nonsense', async () => {
    const { send, code } = await newRoom(MAX_PLAYERS)
    const refusal = async (body: unknown) => {
      const { status, body: answer } = await send(body)
      return [status, answer.error]
    }
    expect(await refusal({ type: 'join', code: 'ZZZ', name: 'X' })).toEqual([404, 'no-room'])
    expect(await refusal({ type: 'sync', code, token: 'guess' })).toEqual([403, 'not-in-room'])
    expect(await refusal({ type: 'join', code, name: 'X' })).toEqual([409, 'room-full'])
    expect(await refusal({ type: 'join', code: 'B', name: 'X' })).toEqual([400, 'bad-request'])
    expect(await refusal({ type: 'create', name: 'X', game: '<script>', level: 'easy' })).toEqual([400, 'bad-request'])
    expect(await refusal(null)).toEqual([400, 'bad-request'])
    expect(await refusal({ type: 'create', name: 'X'.repeat(5000), game: 'sudoku', level: 'easy' })).toEqual([400, 'bad-request'])
  })

  it('holds two in a room for two, and no odd sizes', async () => {
    const { ask, send } = newServer()
    const create = { type: 'create', name: 'Ana', game: 'sudoku', level: 'easy' } as const
    const { room, token } = await ask({ ...create, maxPlayers: 2 })
    expect(room.maxPlayers).toBe(2)
    const guest = await ask({ type: 'join', code: room.code, name: 'Bor' })
    expect((await send({ type: 'join', code: room.code, name: 'Cene' })).body.error).toBe('room-full')
    expect(await ask({ type: 'rooms' })).toMatchObject({ rooms: [{ players: 2, maxPlayers: 2 }] })
    // A seat that comes free can be taken again.
    await ask({ type: 'leave', code: room.code, token: guest.token })
    await ask({ type: 'join', code: room.code, name: 'Cene' })
    expect((await ask({ type: 'sync', code: room.code, token })).room.players).toHaveLength(2)
    for (const maxPlayers of [1, 9, 2.5, '2']) expect((await send({ ...create, maxPlayers })).body.error).toBe('bad-request')
  })

  it('loses nobody when everyone joins at once', async () => {
    const { ask } = newServer()
    const { room } = await ask({ type: 'create', name: 'Host', game: 'sudoku', level: 'easy' })
    await Promise.all(Array.from({ length: 5 }, (_, i) => ask({ type: 'join', code: room.code, name: `P${i}` })))
    const last = await ask({ type: 'join', code: room.code, name: 'Last' })
    expect(last.room.players).toHaveLength(7)
  })

  it('hands the room over when the host leaves, and deletes it after the last player', async () => {
    const { ask, send, code, players, store } = await newRoom(2)
    await ask({ type: 'leave', code, token: players[0].token })
    const { room } = await ask({ type: 'sync', code, token: players[1].token })
    expect(room.hostId).toBe(players[1].id)
    await ask({ type: 'leave', code, token: players[1].token })
    expect(await store.read(code)).toBeNull()
    expect((await send({ type: 'join', code, name: 'X' })).body.error).toBe('no-room')
  })

  it('shows silent players as away, then drops them, but never the one speaking', async () => {
    const { clock, code, sync, players } = await newRoom(2)
    clock.now += 30_000
    expect((await sync(0)).players.map((player) => player.away)).toEqual([false, true])
    clock.now += DROP_AFTER_MS + 1
    const room = await sync(1)
    expect(room.players.map((player) => player.id)).toEqual([players[1].id])
    expect(room).toMatchObject({ code, hostId: players[1].id })
  })

  it('forgets rooms nobody has used for a while', async () => {
    const { clock, send, code } = await newRoom(1)
    clock.now += ROOM_EXPIRES_MS + 1
    expect((await send({ type: 'join', code, name: 'X' })).body.error).toBe('no-room')
  })
})

describe('codes', () => {
  it('are different words of 3 to 6 letters', () => {
    expect(CODE_WORDS.filter((word) => !/^[A-Z]{3,6}$/.test(word))).toEqual([])
    expect(new Set(CODE_WORDS).size).toBe(CODE_WORDS.length)
    expect(CODE_WORDS.length).toBeGreaterThan(250)
  })

  it('are never one letter apart, so a slip leads nowhere', () => {
    const oneApart = (a: string, b: string): boolean => {
      if (a.length < b.length) return oneApart(b, a)
      let same = 0
      while (same < b.length && a[same] === b[same]) same++
      return a.slice(same + 1) === b.slice(a.length === b.length ? same + 1 : same)
    }
    const close = CODE_WORDS.flatMap((a, i) => CODE_WORDS.slice(i + 1).filter((b) => oneApart(a, b)).map((b) => `${a}/${b}`))
    expect(close).toEqual([])
  })

  it('are still found when most are in use', async () => {
    const { ask } = newServer()
    for (let i = 0; i < CODE_WORDS.length * 0.8; i++) await ask({ type: 'create', name: 'X', game: 'sudoku', level: 'easy' })
  })

  it('never put two groups in one room, and come free again', async () => {
    const { ask, clock } = newServer()
    const create = () => ask({ type: 'create', name: 'X', game: 'sudoku', level: 'easy' }).then(({ room }) => room.code)
    const codes: string[] = []
    for (let i = 0; i < 100; i++) codes.push(await create())
    expect(new Set(codes).size).toBe(100)
    // Many more rooms than words, over time.
    for (let day = 0; day < 10; day++) {
      clock.now += ROOM_EXPIRES_MS + 1
      for (let i = 0; i < 100; i++) await create()
    }
  })
})

describe('the list of rooms', () => {
  it('shows every open room of every game, waiting ones first, without secrets', async () => {
    const { ask, send, players, start } = await newRoom(2)
    const other = await ask({ type: 'create', name: 'Zoe', game: 'queens', level: 'hard' })
    await start()
    const { body } = await send({ type: 'rooms' })
    const { rooms } = body as unknown as { rooms: RoomSummary[] }
    expect(rooms).toMatchObject([
      { code: other.room.code, host: 'Zoe', game: 'queens', level: 'hard', players: 1, racing: false },
      { host: 'A', game: 'sudoku', players: 2, racing: true },
    ])
    for (const { token } of [...players, other]) expect(JSON.stringify(rooms)).not.toContain(token)
  })

  it('leaves out rooms that everybody closed', async () => {
    const { ask, clock } = await newRoom(2)
    clock.now += 80_000
    expect(await ask({ type: 'rooms' })).toMatchObject({ rooms: [] })
  })
})

describe('races', () => {
  it('can only be started by the host, with someone to race', async () => {
    const { send, ask, code, players } = await newRoom(1)
    expect((await send({ type: 'start', code, token: players[0].token })).body.error).toBe('too-few-players')
    const guest = await ask({ type: 'join', code, name: 'B' })
    expect((await send({ type: 'start', code, token: guest.token })).body.error).toBe('not-host')
    expect((await send({ type: 'setup', code, token: guest.token, game: 'hanoi', level: '4' })).body.error).toBe('not-host')
  })

  it('only takes the players who said they are ready, and asks again every time', async () => {
    const { ask, send, code, players, ready, sync, clock } = await newRoom(3)
    const host = players[0].token
    const readiness = async () => (await sync(0)).players.map((player) => player.ready)
    expect((await send({ type: 'start', code, token: host })).body.error).toBe('nobody-ready')
    await ready(1)
    await ready(2)
    await ready(2, false)
    expect(await readiness()).toEqual([true, true, false])
    const { room } = await ask({ type: 'start', code, token: host })
    expect(room.round!.racers.map((racer) => racer.id)).toEqual([players[0].id, players[1].id])
    expect(await readiness()).toEqual([true, false, false])
    clock.now += COUNTDOWN_MS
    // The one sitting out can neither win nor hold anything up.
    expect((await sync(2, 'solved', 1)).round!.winnerId).toBeNull()
    expect((await sync(1, 'solved', 1)).round!.winnerId).toBe(players[1].id)
  })

  it('asks again when the host picks something else', async () => {
    const { ask, code, players, ready } = await newRoom(2)
    const setup = async (level: string) =>
      (await ask({ type: 'setup', code, token: players[0].token, game: 'sudoku', level })).room.players[1].ready
    await ready(1)
    expect(await setup('easy')).toBe(true)
    expect(await setup('hard')).toBe(false)
  })

  it('gives everyone the same puzzle and start, and the first to solve it the win', async () => {
    const { clock, start, sync, players } = await newRoom(3)
    const started = await start()
    expect((await sync(1, null, 0.5)).round).toMatchObject({ seed: started.round!.seed, startAt: started.round!.startAt, winnerId: null })
    clock.now += 60_000
    const won = await sync(1, 'solved', 1)
    expect(won.round).toMatchObject({ winnerId: players[1].id })
    clock.now += 5000
    const second = await sync(0, 'solved', 1)
    expect(second.round!.winnerId).toBe(players[1].id)
    expect(second.round!.racers.map((racer) => racer.finishedMs)).toEqual([65_000, 60_000, null])
    expect(second.players.map((player) => player.wins)).toEqual([0, 1, 0])
    // Hearing it twice changes nothing.
    clock.now += 5000
    expect((await sync(1, 'solved', 1)).round).toEqual(second.round)
  })

  it('agrees on one winner when both solve it at the same moment', async () => {
    const { start, sync } = await newRoom(2)
    await start()
    await Promise.all([sync(0, 'solved', 1), sync(1, 'solved', 1)])
    const { round, players } = await sync(0)
    const best = round!.racers.toSorted((a, b) => a.finishedMs! - b.finishedMs!)
    expect(best[0].finishedMs).toBeLessThan(best[1].finishedMs!)
    expect(round!.winnerId).toBe(best[0].id)
    expect(players.reduce((sum, player) => sum + player.wins, 0)).toBe(1)
  })

  it('ignores reports from before the start and from other rounds', async () => {
    const { ask, code, players, sync, clock, ready } = await newRoom(2)
    await ready(1)
    await ask({ type: 'start', code, token: players[0].token })
    expect((await sync(0, 'solved', 1)).round!.winnerId).toBeNull()
    clock.now += COUNTDOWN_MS
    expect((await sync(0, 'solved', 1, 2)).round!.winnerId).toBeNull()
  })

  it('goes to the last one racing when the others give up or leave', async () => {
    const { ask, code, players, start, sync } = await newRoom(3)
    await start()
    expect((await sync(0, 'out')).round!.winnerId).toBeNull()
    await ask({ type: 'leave', code, token: players[1].token })
    const room = await sync(2)
    expect(room.round!.winnerId).toBe(players[2].id)
    expect(room.players.find((player) => player.id === players[2].id)!.wins).toBe(1)
  })

  it('runs one round at a time, and lets latecomers into the next', async () => {
    const { ask, send, code, players, start, sync } = await newRoom(2)
    const host = players[0].token
    const first = await start()
    expect((await send({ type: 'start', code, token: host })).body.error).toBe('round-running')
    expect((await send({ type: 'lobby', code, token: host })).body.error).toBe('round-running')
    const late = await ask({ type: 'join', code, name: 'Late' })
    expect(late.room.round!.racers).toHaveLength(2)
    await sync(1, 'solved', 1)
    const lobby = await ask({ type: 'lobby', code, token: host })
    expect(lobby.room.round).toBeNull()
    players.push({ id: late.room.you, token: late.token })
    const next = await start()
    expect(next.round).toMatchObject({ number: 2 })
    expect(next.round!.racers).toHaveLength(3)
    expect(next.round!.seed).not.toBe(first.round!.seed)
  })
})

describe('games against each other', () => {
  /** A room about to play, and a way to move for a player by their place in the room. */
  async function newMatch(count: number, game: string, level: string) {
    const room = await newRoom(count)
    const { ask, code, players } = room
    await ask({ type: 'setup', code, token: players[0].token, game, level })
    const { match } = await room.start()
    const move = (i: number, by: number | number[], turn: number, number = match!.number) =>
      room.send({ type: 'move', code, token: players[i].token, match: number, turn, move: by })
    return { ...room, match: match!, move }
  }

  it('take turns, refuse moves out of turn, and count one sent twice only once', async () => {
    const { match, move, sync, players } = await newMatch(2, 'four-in-a-row', 'classic')
    expect(match).toMatchObject({ number: 1, you: 0, turns: [0], winners: null, moves: 0 })
    expect((await move(1, 3, 0)).body.error).toBe('bad-move')
    const moved = (await move(0, 3, 0)).body.room.match
    expect(moved).toMatchObject({ moves: 1, turns: [1] })
    expect((await move(0, 3, 0)).body.room.match).toEqual(moved)
    expect((await move(1, 99, 0)).body.error).toBe('bad-move')
    for (let i = 0; i < 3; i++) {
      await move(1, 4, i)
      await move(0, 3, i + 1)
    }
    const room = await sync(1)
    expect(room.match).toMatchObject({ winners: [0], turns: [], you: 1 })
    expect(room.players.map((player) => player.wins)).toEqual([1, 0])
    expect(room.match!.seats[0].id).toBe(players[0].id)
    // Late moves and hearing it again change nothing.
    expect((await move(1, 0, 3)).body.room.match!.winners).toEqual([0])
  })

  it('go to whoever stays when the other gives up or leaves', async () => {
    const resigned = await newMatch(2, 'reversi', '8')
    const { room } = await resigned.ask({ type: 'resign', code: resigned.code, token: resigned.players[0].token, match: 1 })
    expect(room.match).toMatchObject({ winners: [1] })
    expect(room.players.map((player) => player.wins)).toEqual([0, 1])
    const left = await newMatch(3, 'dots-and-boxes', '4')
    await left.ask({ type: 'leave', code: left.code, token: left.players[0].token })
    expect((await left.sync(1)).match).toMatchObject({ winners: null, turns: [1], you: 1 })
    await left.ask({ type: 'leave', code: left.code, token: left.players[2].token })
    expect((await left.sync(1)).match).toMatchObject({ winners: [1] })
  })

  it('go on without someone who went silent', async () => {
    const { clock, sync } = await newMatch(2, 'reversi', '6')
    clock.now += DROP_AFTER_MS + 1
    expect((await sync(1)).match!.winners).toEqual([1])
  })

  it('let those who watched play next, and another player open', async () => {
    const { ask, code, players, sync, start, match } = await newMatch(3, 'four-in-a-row', 'classic')
    const seatsOf = (view: typeof match) => view.seats.map((seat) => players.findIndex(({ id }) => id === seat.id))
    expect(seatsOf(match)).toEqual([0, 1])
    expect((await sync(2)).match).toMatchObject({ you: -1 })
    await ask({ type: 'resign', code, token: players[1].token, match: 1 })
    const second = (await start()).match!
    expect(seatsOf(second).toSorted()).toEqual([0, 2])
    await ask({ type: 'resign', code, token: players[2].token, match: 2 })
    const third = (await start()).match!
    expect(seatsOf(third)).toContain(1)
    const two = await newMatch(2, 'four-in-a-row', 'classic')
    await two.ask({ type: 'resign', code: two.code, token: two.players[1].token, match: 1 })
    expect((await two.start()).match!.seats[0].id).toBe(two.players[1].id)
  })

  it('keep secrets: no request ever shows the ships, cards or dice of others', async () => {
    const { store, code, sync, move } = await newMatch(2, 'sea-battle', 'classic')
    const fleet = [0, 40, 80, 120, 160]
    await Promise.all([move(0, fleet, 0), move(1, fleet, 0)])
    expect((await store.read(code))!.room.match!.state).toMatchObject({ ships: [{ length: 5 }, { length: 5 }] })
    const seen = (await sync(0)).match!.state as { seas: { ships: unknown[]; placed: boolean }[] }
    expect(seen.seas.map((sea) => [sea.placed, sea.ships.length])).toEqual([[true, 5], [true, 0]])
    const cards = (await (await newMatch(2, 'pairs', '24')).sync(1)).match!.state as { cards: unknown[] }
    expect(new Set(cards.cards)).toEqual(new Set([null]))
    const dice = (await (await newMatch(2, 'liars-dice', '5')).sync(1)).match!.state
    expect(dice).not.toHaveProperty('dice')
  })

  it('can be cut short by the host, and take turns with races', async () => {
    const { ask, send, code, players, start } = await newMatch(2, 'pairs', '24')
    const [host, guest] = players.map(({ token }) => token)
    expect((await send({ type: 'start', code, token: host })).body.error).toBe('round-running')
    expect((await send({ type: 'lobby', code, token: guest })).body.error).toBe('not-host')
    expect((await ask({ type: 'lobby', code, token: host })).room).toMatchObject({ match: null, round: null })
    await ask({ type: 'setup', code, token: host, game: 'sudoku', level: 'easy' })
    expect(await start()).toMatchObject({ match: null, round: { number: 2, game: 'sudoku' } })
  })

  it('are won by the whole team when it plays together, at the same time', async () => {
    const { store, code, move, sync, players } = await newMatch(2, 'mines-together', 'easy')
    const { mines, open } = (await store.read(code))!.room.match!.state as { mines: boolean[]; open: boolean[] }
    const safe = mines.flatMap((mine, cell) => (mine || open[cell] ? [] : [cell]))
    const half = Math.ceil(safe.length / 2)
    // Each opens their half without waiting for the other.
    await Promise.all(
      [safe.slice(0, half), safe.slice(half)].map(async (cells, i) => {
        for (const [turn, cell] of cells.entries()) await move(i, [0, cell], turn)
      }),
    )
    const room = await sync(0)
    expect(room.match).toMatchObject({ winners: [0, 1], turns: [] })
    expect(room.players.map((player) => player.wins)).toEqual([1, 1])
    expect(players).toHaveLength(2)
  })

  it('go on with half a team if the game allows, and end otherwise', async () => {
    const mines = await newMatch(2, 'mines-together', 'easy')
    await mines.ask({ type: 'leave', code: mines.code, token: mines.players[1].token })
    expect((await mines.sync(0)).match).toMatchObject({ winners: null })
    await mines.ask({ type: 'resign', code: mines.code, token: mines.players[0].token, match: 1 })
    expect((await mines.sync(0)).match).toMatchObject({ winners: [] })
    const fireworks = await newMatch(2, 'fireworks', '15')
    await fireworks.ask({ type: 'leave', code: fireworks.code, token: fireworks.players[1].token })
    const room = await fireworks.sync(0)
    expect(room.match).toMatchObject({ winners: [] })
    expect(room.players.map((player) => player.wins)).toEqual([0])
  })

  it('refuse nonsense', async () => {
    const { move } = await newMatch(2, 'pairs', '24')
    for (const by of ['1', -1, null, { a: 1 }, Array(11).fill(1), [[1]]]) {
      expect((await move(0, by as number, 0)).body.error).toBe('bad-request')
    }
  })
})
