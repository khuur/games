import { getStore } from '@netlify/blobs'
import type { Room } from './room.ts'
import type { RoomStore } from './store.ts'

/** Rooms as last read for the list. A room's ETag tells whether it has changed since. */
let listed = new Map<string, { etag: string; room: Room }>()

/** Rooms in Netlify Blobs. Strongly consistent, so a player always reads what the others just wrote. */
export function blobStore(): RoomStore {
  const blobs = getStore({ name: 'race-rooms', consistency: 'strong' })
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
    async list() {
      const { blobs: entries } = await blobs.list()
      const found = await Promise.all(
        entries.map(async ({ key, etag }) => {
          const known = listed.get(key)
          if (known?.etag === etag) return known
          const room = (await blobs.get(key, { type: 'json' })) as Room | null
          return room && { etag, room }
        }),
      )
      const current = found.filter((entry) => entry !== null)
      listed = new Map(current.map((entry) => [entry.room.code, entry]))
      return current.map(({ room }) => room)
    },
  }
}
