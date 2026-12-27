import type { Room } from './room.ts'

/** Where rooms are kept. Writes only go through if the room hasn't changed since it was read. */
export interface RoomStore {
  read(code: string): Promise<{ room: Room; version: string } | null>
  /** `version` is the one that was read, or null for a new room. False if someone else got in first. */
  write(room: Room, version: string | null): Promise<boolean>
  remove(code: string): Promise<void>
  /** Every room there is, abandoned ones included. */
  list(): Promise<Room[]>
}

/** Rooms in memory, for the development server and tests. */
export function memoryStore(): RoomStore {
  const rooms = new Map<string, { json: string; version: number }>()
  return {
    async read(code) {
      const entry = rooms.get(code)
      return entry ? { room: JSON.parse(entry.json) as Room, version: String(entry.version) } : null
    },
    async write(room, version) {
      const current = rooms.get(room.code)
      if ((current ? String(current.version) : null) !== version) return false
      rooms.set(room.code, { json: JSON.stringify(room), version: (current?.version ?? 0) + 1 })
      return true
    },
    async remove(code) {
      rooms.delete(code)
    },
    async list() {
      return [...rooms.values()].map(({ json }) => JSON.parse(json) as Room)
    },
  }
}
