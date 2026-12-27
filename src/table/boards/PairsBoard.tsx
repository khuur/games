import {
  Anchor,
  Apple,
  Bell,
  Bike,
  Bird,
  Cat,
  Cherry,
  Cloud,
  Fish,
  Flower2,
  Heart,
  IceCreamCone,
  Key,
  Moon,
  Rocket,
  Star,
  TreePine,
  Umbrella,
  type LucideIcon,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import type { BoardProps } from '../board'
import type { PairsView } from '../rules/pairs'
import { NOBODY } from '../rules/types'

/** As many as the biggest board needs, and easy to tell apart. */
const PICTURES: readonly [name: string, icon: LucideIcon, colour: string][] = [
  ['fish', Fish, '#2f86d8'],
  ['cherries', Cherry, '#dc3545'],
  ['rocket', Rocket, '#7c5cf0'],
  ['tree', TreePine, '#2a9058'],
  ['umbrella', Umbrella, '#d9489a'],
  ['bell', Bell, '#d98a12'],
  ['cat', Cat, '#b0643a'],
  ['anchor', Anchor, '#4a6785'],
  ['heart', Heart, '#e5484d'],
  ['star', Star, '#d9a10c'],
  ['bicycle', Bike, '#1597a0'],
  ['ice cream', IceCreamCone, '#e0708f'],
  ['moon', Moon, '#5b6ee0'],
  ['apple', Apple, '#5f9e2f'],
  ['bird', Bird, '#1a8fc4'],
  ['key', Key, '#a07a1c'],
  ['cloud', Cloud, '#7486a8'],
  ['flower', Flower2, '#b04fd0'],
]

export function PairsBoard({ state, names, canMove, onMove }: BoardProps) {
  const { cards, taken, open, missed } = state as PairsView
  const columns = cards.length === 16 ? 4 : 6
  return (
    <div className="pairs-board" style={{ '--columns': columns, '--rows': cards.length / columns } as CSSProperties}>
      {cards.map((picture, card) => {
        const [name, Picture, colour] = PICTURES[picture ?? 0]
        const owner = taken[card]
        const found = owner !== NOBODY
        const isMissed = missed.includes(card) && card !== open
        return (
          <button
            key={card}
            type="button"
            className={`pairs-card${picture === null ? '' : ' is-up'}${found ? ' is-found' : ''}${isMissed ? ' is-missed' : ''}`}
            data-seat={found ? owner : undefined}
            disabled={!canMove || found || card === open}
            aria-label={`Card ${card + 1}: ${picture === null ? 'face down' : name}${found ? `, ${names[owner]}` : ''}`}
            onClick={() => onMove(card)}
          >
            {picture !== null && <Picture className="pairs-picture" color={colour} aria-hidden="true" />}
          </button>
        )
      })}
    </div>
  )
}
