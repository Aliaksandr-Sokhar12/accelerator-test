import { SESSION_STATUSES, type CreateSessionInput, type Session } from './types'

function sessionsUrl(): URL {
  // Absolute URL so `fetch` works both in the browser and in jsdom.
  return new URL('/api/sessions', window.location.origin)
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.startsAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.startsAt)) &&
    typeof candidate.status === 'string' &&
    (SESSION_STATUSES as readonly string[]).includes(candidate.status)
  )
}

function parseSession(value: unknown): Session {
  if (!isSession(value)) throw new Error('Invalid session in response')
  return value
}

function parseSessions(value: unknown): Session[] {
  if (!Array.isArray(value)) throw new Error('Invalid sessions response')
  return value.map(parseSession)
}

export async function fetchSessions(signal?: AbortSignal): Promise<Session[]> {
  const response = await fetch(sessionsUrl(), { signal })
  if (!response.ok) throw new Error(`Failed to load sessions: ${response.status}`)
  return parseSessions(await response.json())
}

export async function createSession(input: CreateSessionInput): Promise<Session> {
  const response = await fetch(sessionsUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!response.ok) throw new Error(`Failed to create session: ${response.status}`)
  return parseSession(await response.json())
}
