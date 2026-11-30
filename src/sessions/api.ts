import type { CreateSessionInput, Session } from './types'

function sessionsUrl(): URL {
  // Absolute URL so `fetch` works both in the browser and in jsdom.
  return new URL('/api/sessions', window.location.origin)
}

export async function fetchSessions(signal?: AbortSignal): Promise<Session[]> {
  const response = await fetch(sessionsUrl(), { signal })
  if (!response.ok) throw new Error(`Failed to load sessions: ${response.status}`)
  return (await response.json()) as Session[]
}

export async function createSession(input: CreateSessionInput): Promise<Session> {
  const response = await fetch(sessionsUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!response.ok) throw new Error(`Failed to create session: ${response.status}`)
  return (await response.json()) as Session
}
