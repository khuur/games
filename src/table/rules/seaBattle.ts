import { isIndex, type TableMove, type TableRules } from './types.ts'

export interface Ship {
  /** Its top or left end. */
  cell: number
  length: number
  down: boolean
}

interface SeaState {
  size: number
  /** The lengths of the ships each player has. */
  fleet: number[]
  /** Each player's ships, once they are placed. */
  ships: (Ship[] | null)[]
  /** The cells of each player's sea that were shot at. */
  shots: number[][]
  turn: number
  last: { sea: number; cell: number } | null
}

export interface Sea {
  placed: boolean
  hits: number[]
  misses: number[]
  /** All ships in the player's own sea; in the opponent's only those that sank. */
  ships: Ship[]
}

export interface SeaView {
  size: number
  fleet: number[]
  turn: number
  last: SeaState['last']
  seas: Sea[]
}

const LEVELS: Record<string, { size: number; fleet: number[] }> = {
  classic: { size: 10, fleet: [5, 4, 3, 3, 2] },
  quick: { size: 8, fleet: [4, 3, 2, 2] },
}

/** The cells of a ship, or null if it sticks out of the sea. */
export function shipCells({ cell, length, down }: Ship, size: number): number[] | null {
  const end = (down ? Math.floor(cell / size) : cell % size) + length
  return end > size ? null : Array.from({ length }, (_, i) => cell + i * (down ? size : 1))
}

/** Everything within a step of the given cells, diagonals and the cells themselves included. */
function withNeighbours(cells: readonly number[], size: number): Set<number> {
  const all = new Set<number>()
  for (const cell of cells) {
    const row = Math.floor(cell / size)
    const column = cell % size
    for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r++) {
      for (let c = Math.max(0, column - 1); c <= Math.min(size - 1, column + 1); c++) all.add(r * size + c)
    }
  }
  return all
}

/** Whether the ships lie inside the sea without touching each other, not even at a corner. */
export function isFleetPlaced(ships: readonly Ship[], size: number): boolean {
  const blocked = new Set<number>()
  for (const ship of ships) {
    const cells = shipCells(ship, size)
    if (!cells || cells.some((cell) => blocked.has(cell))) return false
    withNeighbours(cells, size).forEach((cell) => blocked.add(cell))
  }
  return true
}

export function randomFleet(fleet: readonly number[], size: number, random: () => number): Ship[] {
  for (;;) {
    const ships: Ship[] = []
    for (const length of fleet) {
      for (let attempt = 0; attempt < 60 && ships.length < fleet.length; attempt++) {
        const ship = { cell: Math.floor(random() * size * size), length, down: random() < 0.5 }
        if (!isFleetPlaced([...ships, ship], size)) continue
        ships.push(ship)
        break
      }
    }
    if (ships.length === fleet.length) return ships
  }
}

/** A fleet as a move: each ship's cell and direction in one number, in the order of the lengths. */
export const fleetMove = (ships: readonly Ship[]): number[] => ships.map(({ cell, down }) => cell * 2 + (down ? 1 : 0))

function readFleet(move: TableMove, { fleet, size }: SeaState): Ship[] | null {
  if (!Array.isArray(move) || move.length !== fleet.length) return null
  if (!move.every((code) => isIndex(code, size * size * 2))) return null
  const ships = move.map((code, i) => ({ cell: code >> 1, length: fleet[i], down: code % 2 === 1 }))
  return isFleetPlaced(ships, size) ? ships : null
}

const isSunk = (ship: Ship, shots: readonly number[], size: number) =>
  shipCells(ship, size)!.every((cell) => shots.includes(cell))

export const seaBattle: TableRules<SeaState, SeaView> = {
  players: [2, 2],
  levels: ['classic', 'quick'],
  deal: (_players, level) => ({ ...LEVELS[level], ships: [null, null], shots: [[], []], turn: 0, last: null }),
  // Both place their ships at the same time.
  turns(state) {
    const placing = [0, 1].filter((seat) => !state.ships[seat])
    return placing.length ? placing : [state.turn]
  },
  play(state, seat, move) {
    if (!state.ships[seat]) {
      const ships = readFleet(move, state)
      return ships && { ...state, ships: state.ships.with(seat, ships) }
    }
    const sea = 1 - seat
    const { size } = state
    const before = state.shots[sea]
    if (!isIndex(move, size * size) || before.includes(move)) return null
    const target = state.ships[sea]!.find((ship) => shipCells(ship, size)!.includes(move))
    const shots = new Set([...before, move])
    // Ships never touch, so the water around a sunken one needs no more shots.
    if (target && isSunk(target, [...shots], size)) {
      withNeighbours(shipCells(target, size)!, size).forEach((cell) => shots.add(cell))
    }
    // A hit earns another shot.
    return { ...state, shots: state.shots.with(sea, [...shots]), turn: target ? seat : sea, last: { sea, cell: move } }
  },
  winners(state) {
    const beaten = [0, 1].filter((seat) => state.ships[seat]?.every((ship) => isSunk(ship, state.shots[seat], state.size)))
    return beaten.length ? [1 - beaten[0]] : null
  },
  view({ size, fleet, turn, last, ships, shots }, seat, over) {
    return {
      size,
      fleet,
      turn,
      last,
      seas: ships.map((owned, owner) => {
        const taken = new Set((owned ?? []).flatMap((ship) => shipCells(ship, size)!))
        return {
          placed: owned !== null,
          hits: shots[owner].filter((cell) => taken.has(cell)),
          misses: shots[owner].filter((cell) => !taken.has(cell)),
          ships: (owned ?? []).filter((ship) => over || owner === seat || isSunk(ship, shots[owner], size)),
        }
      }),
    }
  },
}
