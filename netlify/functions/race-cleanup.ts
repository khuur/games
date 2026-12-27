import { blobStore } from '../../server/blobStore.ts'
import { isExpired } from '../../server/room.ts'

/** Rooms are deleted when the last player leaves; this clears the ones everybody just closed. */
export default async () => {
  const store = blobStore()
  for (const room of await store.list()) {
    if (isExpired(room, Date.now())) await store.remove(room.code)
  }
}

export const config = { schedule: '@hourly' }
