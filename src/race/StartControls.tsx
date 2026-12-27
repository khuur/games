import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { MIN_RACERS, readyPlayers, type RoomView } from './protocol'
import { roomClient } from './roomClient'

/** A guest's go-ahead for the next race. Pressing it again takes it back. */
export function ReadyButton({ room }: { room: RoomView }) {
  const ready = room.players.find((player) => player.id === room.you)?.ready ?? false
  return (
    <button
      type="button"
      className={`button ${ready ? 'is-active' : 'button-primary'}`}
      aria-pressed={ready}
      onClick={() => void roomClient.setReady(!ready)}
    >
      <Check aria-hidden="true" />
      I&apos;m ready
    </button>
  )
}

interface StartButtonProps {
  room: RoomView
  disabled?: boolean
  icon: ReactNode
  label: string
  /** The most the game can seat; the rest watch. */
  seats?: number
}

/** The host's go-ahead, which starts the race for everyone who is ready. */
export function StartButton({ room, disabled = false, icon, label, seats = Infinity }: StartButtonProps) {
  const ready = readyPlayers(room).length
  const enough = ready >= MIN_RACERS
  const all = room.players.length
  return (
    <button
      type="button"
      className="button button-primary"
      disabled={disabled || !enough}
      onClick={() => void roomClient.start()}
    >
      {icon}
      {enough && ready < all && ready < seats ? `Start with ${ready} of ${all}` : label}
    </button>
  )
}
