import { useEffect, useState } from 'react'
import { fetchSessions } from './api'
import { CreateSessionForm } from './CreateSessionForm'
import { SESSION_STATUSES, type Session, type SessionStatus } from './types'

type LoadState = 'loading' | 'error' | 'success'
type StatusFilter = 'all' | SessionStatus

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function isStatusFilter(value: string): value is StatusFilter {
  return value === 'all' || (SESSION_STATUSES as readonly string[]).includes(value)
}

export function SessionsWorkspace() {
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [sessions, setSessions] = useState<Session[]>([])
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [isFormOpen, setIsFormOpen] = useState(false)

  // Incremented by Retry to re-run the load effect.
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchSessions(controller.signal)
      .then((data) => {
        setSessions(data)
        setLoadState('success')
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState('error')
      })
    return () => controller.abort()
  }, [loadAttempt])

  function retry() {
    setLoadState('loading')
    setLoadAttempt((attempt) => attempt + 1)
  }

  function handleCreated(session: Session) {
    setSessions((current) => [...current, session])
    setFilter('all')
    setIsFormOpen(false)
  }

  const visibleSessions = sessions
    .filter((session) => filter === 'all' || session.status === filter)
    .toSorted((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt))

  return (
    <main className="workspace">
      <h1>Training sessions</h1>

      {loadState === 'loading' ? <p>Loading sessions…</p> : null}

      {loadState === 'error' ? (
        <div role="alert" className="load-error">
          <p>Could not load sessions.</p>
          <button type="button" onClick={retry}>
            Retry
          </button>
        </div>
      ) : null}

      {loadState === 'success' ? (
        <>
          <div className="toolbar">
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={filter}
              onChange={(event) => {
                const { value } = event.target
                if (isStatusFilter(value)) setFilter(value)
              }}
            >
              <option value="all">All</option>
              {SESSION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            {isFormOpen ? null : (
              <button type="button" onClick={() => setIsFormOpen(true)}>
                New session
              </button>
            )}
          </div>

          {isFormOpen ? (
            <CreateSessionForm onCreated={handleCreated} onCancel={() => setIsFormOpen(false)} />
          ) : null}

          {visibleSessions.length === 0 ? (
            <p>No sessions found.</p>
          ) : (
            <ul className="session-list">
              {visibleSessions.map((session) => (
                <li key={session.id} className="session">
                  <span className="session-title">{session.title}</span>
                  <span className="session-status">{session.status}</span>
                  <time dateTime={session.startsAt}>
                    {dateTimeFormat.format(new Date(session.startsAt))}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </main>
  )
}
