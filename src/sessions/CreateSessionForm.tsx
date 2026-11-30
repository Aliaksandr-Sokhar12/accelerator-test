import { useRef, useState, type FormEvent } from 'react'
import { createSession } from './api'
import type { Session } from './types'
import { validateStartsAt, validateTitle } from './validation'

type CreateSessionFormProps = {
  onCreated: (session: Session) => void
  onCancel: () => void
}

type FieldErrors = {
  title: string | null
  startsAt: string | null
}

const NO_ERRORS: FieldErrors = { title: null, startsAt: null }

export function CreateSessionForm({ onCreated, onCancel }: CreateSessionFormProps) {
  const [title, setTitle] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [errors, setErrors] = useState<FieldErrors>(NO_ERRORS)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Blocks a second submit before React re-renders the disabled button.
  const submittingRef = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) return

    const nextErrors: FieldErrors = {
      title: validateTitle(title),
      startsAt: validateStartsAt(startsAt, Date.now()),
    }
    setErrors(nextErrors)
    setSubmitError(null)
    if (nextErrors.title !== null || nextErrors.startsAt !== null) return

    submittingRef.current = true
    setIsSubmitting(true)
    try {
      const session = await createSession({
        title: title.trim(),
        startsAt: new Date(startsAt).toISOString(),
      })
      onCreated(session)
    } catch {
      setSubmitError('Could not create session. Please try again.')
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <form className="create-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="session-title">Title</label>
        <input
          id="session-title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={errors.title !== null}
          aria-describedby={errors.title !== null ? 'session-title-error' : undefined}
        />
        {errors.title !== null ? (
          <p id="session-title-error" className="field-error">
            {errors.title}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="session-starts-at">Start date and time</label>
        <input
          id="session-starts-at"
          type="datetime-local"
          value={startsAt}
          onChange={(event) => setStartsAt(event.target.value)}
          aria-invalid={errors.startsAt !== null}
          aria-describedby={errors.startsAt !== null ? 'session-starts-at-error' : undefined}
        />
        {errors.startsAt !== null ? (
          <p id="session-starts-at-error" className="field-error">
            {errors.startsAt}
          </p>
        ) : null}
      </div>

      {submitError !== null ? (
        <p role="alert" className="form-error">
          {submitError}
        </p>
      ) : null}

      <div className="actions">
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating…' : 'Create session'}
        </button>
        <button type="button" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </button>
      </div>
    </form>
  )
}
