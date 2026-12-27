import { useSyncExternalStore } from 'react'
import { roomClient, type RoomSnapshot } from './roomClient'

/** The room this player is in, kept up to date for as long as the component is mounted. */
export function useRoom(): RoomSnapshot {
  return useSyncExternalStore(roomClient.subscribe, roomClient.getSnapshot)
}
