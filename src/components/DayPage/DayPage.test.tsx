import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DayPage } from './DayPage'

describe('DayPage', () => {
  it('shows the current day in Russian on an empty day screen', () => {
    render(<DayPage now={new Date('2026-12-21T12:00:00')} />)

    expect(
      screen.getByRole('heading', { name: 'Переговорная' }),
    ).toBeInTheDocument()
    expect(screen.getByText('21 декабря 2026 г.')).toBeInTheDocument()
    expect(screen.getByText('понедельник')).toBeInTheDocument()
    expect(screen.getByText('На этот день броней нет')).toBeInTheDocument()
  })
})
