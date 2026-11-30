export const TITLE_MIN_LENGTH = 3
export const TITLE_MAX_LENGTH = 80

export const TITLE_ERROR = 'Title must be 3–80 characters.'
export const STARTS_AT_ERROR = 'Start date and time must be in the future.'

export function validateTitle(raw: string): string | null {
  const length = raw.trim().length
  if (length < TITLE_MIN_LENGTH || length > TITLE_MAX_LENGTH) return TITLE_ERROR
  return null
}

/**
 * `localValue` is a `datetime-local` input value, interpreted in the
 * browser's local time zone.
 */
export function validateStartsAt(localValue: string, now: number): string | null {
  if (localValue === '') return STARTS_AT_ERROR
  const time = new Date(localValue).getTime()
  if (Number.isNaN(time) || time <= now) return STARTS_AT_ERROR
  return null
}
