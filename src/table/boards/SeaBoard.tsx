import { Check, RotateCw, Shuffle } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import type { BoardProps } from '../board'
import { fleetMove, isFleetPlaced, randomFleet, shipCells, type Sea, type SeaView, type Ship } from '../rules/seaBattle'

/** First everyone places their ships, then they take shots at each other's sea. */
export function SeaBoard({ state, you, names, canMove, over, onMove }: BoardProps) {
  const view = state as SeaView
  if (you >= 0 && !view.seas[you].placed && !over) return <Harbour view={view} canMove={canMove} onMove={onMove} />

  // The sea to shoot at comes first and is the bigger one.
  const order = you >= 0 ? [1 - you, you] : [0, 1]
  return (
    <div className={`sea-boards${you >= 0 ? ' is-playing' : ''}`}>
      {order.map((owner) => (
        <figure key={owner} className={owner === you ? 'is-own' : undefined}>
          <figcaption>
            {owner === you ? 'Your ships' : `${names[owner]}’s sea`}
            <span className="sea-left">{shipsLeft(view, view.seas[owner])}</span>
          </figcaption>
          <SeaGrid
            view={view}
            owner={owner}
            canShoot={canMove && owner !== you && view.seas[owner].placed}
            onShoot={onMove}
          />
        </figure>
      ))}
    </div>
  )
}

function shipsLeft({ fleet, size }: SeaView, sea: Sea): string {
  if (!sea.placed) return 'placing ships'
  const sunk = sea.ships.filter((ship) => shipCells(ship, size)!.every((cell) => sea.hits.includes(cell))).length
  return `${fleet.length - sunk} of ${fleet.length} afloat`
}

interface SeaGridProps {
  view: SeaView
  owner: number
  canShoot: boolean
  onShoot: (cell: number) => void
}

function SeaGrid({ view, owner, canShoot, onShoot }: SeaGridProps) {
  const { size, last } = view
  const { hits, misses, ships } = view.seas[owner]
  return (
    <div className="sea-grid" style={{ '--columns': size, '--rows': size } as CSSProperties}>
      {ships.map((ship) => (
        <ShipShape key={ship.cell} ship={ship} size={size} sunk={shipCells(ship, size)!.every((cell) => hits.includes(cell))} />
      ))}
      {Array.from({ length: size * size }, (_, cell) => {
        const shot = hits.includes(cell) ? 'hit' : misses.includes(cell) ? 'miss' : null
        const isLast = last?.sea === owner && last.cell === cell
        const place = `${String.fromCharCode(65 + (cell % size))}${Math.floor(cell / size) + 1}`
        return (
          <button
            key={cell}
            type="button"
            className={`sea-cell${shot ? ` is-${shot}` : ''}${isLast ? ' is-last' : ''}`}
            style={placeAt(cell, size)}
            disabled={!canShoot || shot !== null}
            aria-label={shot ? `${place}: ${shot}` : place}
            onClick={() => onShoot(cell)}
          />
        )
      })}
    </div>
  )
}

const placeAt = (cell: number, size: number): CSSProperties => ({
  gridRowStart: Math.floor(cell / size) + 1,
  gridColumnStart: (cell % size) + 1,
})

function ShipShape({ ship, size, sunk = false, selected = false }: { ship: Ship; size: number; sunk?: boolean; selected?: boolean }) {
  return (
    <span
      className={`sea-ship${sunk ? ' is-sunk' : ''}${selected ? ' is-selected' : ''}`}
      style={{
        ...placeAt(ship.cell, size),
        [ship.down ? 'gridRowEnd' : 'gridColumnEnd']: `span ${ship.length}`,
        // Percentages go by the width, which for a ship that lies across is several cells.
        margin: `${8 / (ship.down ? 1 : ship.length)}%`,
      }}
    />
  )
}

/** Placing the ships: shuffle them until they look right, or move them one by one. */
function Harbour({ view, canMove, onMove }: { view: SeaView; canMove: boolean; onMove: BoardProps['onMove'] }) {
  const { size, fleet } = view
  const [ships, setShips] = useState(() => randomFleet(fleet, size, Math.random))
  const [selected, setSelected] = useState<number | null>(null)
  const [blocked, setBlocked] = useState(false)

  /** Moves the selected ship, as long as it fits there. */
  const change = (index: number, ship: Ship) => {
    const next = ships.with(index, ship)
    const fits = isFleetPlaced(next, size)
    if (fits) setShips(next)
    setBlocked(!fits)
  }

  const press = (cell: number) => {
    const pressed = ships.findIndex((ship) => shipCells(ship, size)!.includes(cell))
    setBlocked(false)
    if (pressed >= 0) setSelected(pressed)
    else if (selected !== null) change(selected, { ...ships[selected], cell })
  }

  return (
    <div className="sea-harbour">
      <p role="status">
        {blocked
          ? 'No room for it there. Ships may not touch each other.'
          : selected === null
            ? 'Place your ships: shuffle them, or tap one to move it.'
            : 'Now tap where its top or left end should go.'}
      </p>
      <div className="sea-grid" style={{ '--columns': size, '--rows': size } as CSSProperties}>
        {ships.map((ship, i) => (
          <ShipShape key={i} ship={ship} size={size} selected={i === selected} />
        ))}
        {Array.from({ length: size * size }, (_, cell) => {
          const ship = ships.find((candidate) => shipCells(candidate, size)!.includes(cell))
          const place = `${String.fromCharCode(65 + (cell % size))}${Math.floor(cell / size) + 1}`
          return (
            <button
              key={cell}
              type="button"
              className="sea-cell"
              style={placeAt(cell, size)}
              aria-label={ship ? `${place}: ship of ${ship.length}` : place}
              onClick={() => press(cell)}
            />
          )
        })}
      </div>
      <div className="table-actions">
        <button
          type="button"
          className="button"
          onClick={() => {
            setShips(randomFleet(fleet, size, Math.random))
            setSelected(null)
            setBlocked(false)
          }}
        >
          <Shuffle aria-hidden="true" />
          Shuffle
        </button>
        <button
          type="button"
          className="button"
          disabled={selected === null}
          onClick={() => {
            if (selected !== null) change(selected, { ...ships[selected], down: !ships[selected].down })
          }}
        >
          <RotateCw aria-hidden="true" />
          Turn
        </button>
        <button type="button" className="button button-primary" disabled={!canMove} onClick={() => onMove(fleetMove(ships))}>
          <Check aria-hidden="true" />
          Done
        </button>
      </div>
    </div>
  )
}
