export const SESSION_STATUSES = ['scheduled', 'completed', 'cancelled'] as const

export type SessionStatus = (typeof SESSION_STATUSES)[number]

export type Session = {
  id: string
  title: string
  status: SessionStatus
  /** ISO-8601 date-time string. */
  startsAt: string
}

export type CreateSessionInput = {
  /** Already trimmed title. */
  title: string
  /** ISO-8601 date-time string. */
  startsAt: string
}
