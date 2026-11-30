import { delay, http, HttpResponse } from 'msw'
import type { CreateSessionInput, Session } from '../sessions/types'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

function createSeed(): Session[] {
  const now = Date.now()
  const at = (offset: number) => new Date(now + offset).toISOString()
  // Intentionally not sorted by `startsAt`.
  return [
    { id: 'seed-1', title: 'Strength basics', status: 'scheduled', startsAt: at(3 * DAY) },
    { id: 'seed-2', title: 'Morning mobility', status: 'completed', startsAt: at(-2 * DAY) },
    { id: 'seed-3', title: 'Interval running', status: 'scheduled', startsAt: at(1 * DAY) },
    { id: 'seed-4', title: 'Yoga flow', status: 'cancelled', startsAt: at(2 * DAY + 2 * HOUR) },
    { id: 'seed-5', title: 'Core endurance', status: 'completed', startsAt: at(-5 * DAY) },
  ]
}

let sessions: Session[] = createSeed()

export function resetMockSessions(): void {
  sessions = createSeed()
}

// Manual-check helper: `?mockError=list` or `?mockError=create` makes the
// first matching request fail with 500; later requests succeed.
const mockError = new URLSearchParams(globalThis.location?.search ?? '').get('mockError')
let listErrorPending = mockError === 'list'
let createErrorPending = mockError === 'create'

export const handlers = [
  http.get('/api/sessions', async () => {
    // Decide on arrival, not after the random delay: StrictMode sends two
    // concurrent GETs (the first is aborted by the client but still reaches
    // this handler), and both must fail. Retry is only possible after a 500
    // was delivered, by which time the flag is cleared.
    const shouldFail = listErrorPending
    await delay()
    if (shouldFail) {
      listErrorPending = false
      return new HttpResponse(null, { status: 500 })
    }
    return HttpResponse.json(sessions)
  }),

  http.post('/api/sessions', async ({ request }) => {
    await delay()
    if (createErrorPending) {
      createErrorPending = false
      return new HttpResponse(null, { status: 500 })
    }
    const input = (await request.json()) as CreateSessionInput
    const session: Session = {
      id: crypto.randomUUID(),
      title: input.title,
      startsAt: input.startsAt,
      status: 'scheduled',
    }
    sessions = [...sessions, session]
    return HttpResponse.json(session, { status: 201 })
  }),
]
