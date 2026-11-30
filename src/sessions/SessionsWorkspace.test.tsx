import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../App'

function toDateTimeLocal(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

async function renderLoadedList() {
  render(<App />)
  return screen.findByRole('list')
}

function visibleStatuses(list: HTMLElement): string[] {
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.session-status')?.textContent ?? '')
}

describe('Training sessions workspace', () => {
  it('filters sessions by status and returns to all', async () => {
    const list = await renderLoadedList()
    expect(visibleStatuses(list)).toHaveLength(5)

    const filter = screen.getByLabelText('Status')
    fireEvent.change(filter, { target: { value: 'completed' } })
    expect(visibleStatuses(screen.getByRole('list'))).toEqual(['completed', 'completed'])

    fireEvent.change(filter, { target: { value: 'all' } })
    expect(visibleStatuses(screen.getByRole('list'))).toHaveLength(5)
  })

  it('creates a session and shows it in the list with the filter reset to All', async () => {
    await renderLoadedList()
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'completed' } })

    fireEvent.click(screen.getByRole('button', { name: 'New session' }))
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: '  Evening stretch  ' } })
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    fireEvent.change(screen.getByLabelText('Start date and time'), {
      target: { value: toDateTimeLocal(tomorrow) },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create session' }))

    const title = await screen.findByText('Evening stretch')
    const item = title.closest('li')
    expect(item).not.toBeNull()
    expect(item?.querySelector('.session-status')?.textContent).toBe('scheduled')
    expect((screen.getByLabelText('Status') as HTMLSelectElement).value).toBe('all')
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
  })
})
