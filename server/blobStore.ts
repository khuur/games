import { getStore } from '@netlify/blobs'
import type { Room } from './room.ts'
import type { RoomStore } from './store.ts'

/** Rooms in Netlify Blobs. Strongly consistent, so a player always reads what the others just wrote. */
const openStore = () => getStore({ name: 'race-rooms', consistency: 'strong' })

export function blobStore(): RoomStore {
  const blobs = openStore()
  return {
    async read(code) {
      const entry = await blobs.getWithMetadata(code, { type: 'json' })
      if (!entry) return null
      // Without a version a write couldn't tell whether it overwrites someone else's.
      if (!entry.etag) throw new Error('Netlify Blobs returned no ETag')
      return { room: entry.data as Room, version: entry.etag }
    },
    async write(room, version) {
      const { modified } = await blobs.setJSON(room.code, room, version === null ? { onlyIfNew: true } : { onlyIfMatch: version })
      return modified
    },
    async remove(code) {
      await blobs.delete(code)
    },
  }
}

/** Deletes the rooms that `isExpired` says nobody uses any more. */
export async function removeExpired(isExpired: (room: Room) => boolean): Promise<void> {
  const blobs = openStore()
  const { blobs: entries } = await blobs.list()
  for (const { key } of entries) {
    const room = (await blobs.get(key, { type: 'json' })) as Room | null
    if (room && isExpired(room)) await blobs.delete(key)
  }
}
