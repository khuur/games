import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { RACE_ENDPOINT } from '../src/race/protocol.ts'
import { handleRace } from './handler.ts'
import { memoryStore } from './store.ts'

/**
 * Runs the race server inside `npm run dev` and `npm run preview`, with rooms in memory. On
 * Netlify the same code runs as a function (netlify/functions/race.ts).
 */
export function raceServer(): Plugin {
  const store = memoryStore()

  const serve = async (incoming: IncomingMessage, outgoing: ServerResponse) => {
    const chunks: Buffer[] = []
    for await (const chunk of incoming) chunks.push(chunk as Buffer)
    const hasBody = incoming.method !== 'GET' && incoming.method !== 'HEAD'
    const request = new Request(new URL(RACE_ENDPOINT, 'http://localhost'), {
      method: incoming.method,
      body: hasBody ? Buffer.concat(chunks) : undefined,
    })
    const response = await handleRace(request, store)
    outgoing.writeHead(response.status, Object.fromEntries(response.headers))
    outgoing.end(await response.text())
  }

  const middleware = (incoming: IncomingMessage, outgoing: ServerResponse, next: (error?: unknown) => void) => {
    serve(incoming, outgoing).catch(next)
  }

  return {
    name: 'race-server',
    configureServer: (server) => void server.middlewares.use(RACE_ENDPOINT, middleware),
    configurePreviewServer: (server) => void server.middlewares.use(RACE_ENDPOINT, middleware),
  }
}
