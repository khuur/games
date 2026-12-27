import { blobStore } from '../../server/blobStore.ts'
import { handleRace } from '../../server/handler.ts'

/** Race rooms, at /.netlify/functions/race (see src/race/protocol.ts for what it understands). */
export default (request: Request) => handleRace(request, blobStore())
