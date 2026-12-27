import { removeExpired } from '../../server/blobStore.ts'
import { ROOM_EXPIRES_MS } from '../../server/room.ts'

/** Rooms are deleted when the last player leaves; this clears the ones everybody just closed. */
export default async () => {
  await removeExpired((room) => Date.now() - room.updatedAt > ROOM_EXPIRES_MS)
}

export const config = { schedule: '@daily' }
