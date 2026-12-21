/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { BookingsApi } from '../../api/bookingsApi'
import type { Booking, CreateBookingInput, UpdateBookingInput } from '../../api/types'
import { ApiError } from '../../api/apiError'
import { CalendarStore } from '../../stores/CalendarStore'
import { StoreProvider } from '../../stores/StoreContext'
import { DayPage } from './DayPage'
import gridStyles from '../DayGrid/DayGrid.module.css'
import headerStyles from '../DayHeader/DayHeader.module.css'
import modalStyles from '../BookingModal/BookingModal.module.css'

const now = new Date(2026, 11, 21, 10, 15, 0)

class FakeApi implements BookingsApi {
  bookings: Booking[] = []
  listError: Error | null = null
  createError: Error | null = null
  deleteError: Error | null = null
  nextId = 1

  async listByDate(date: string): Promise<Booking[]> {
    if (this.listError) {
      throw this.listError
    }
    return this.bookings.filter((item) => item.date === date)
  }

  async create(input: CreateBookingInput): Promise<Booking> {
    if (this.createError) {
      throw this.createError
    }

    const booking: Booking = {
      id: `booking-${this.nextId}`,
      ...input,
      title: input.title.trim(),
    }
    this.nextId += 1
    this.bookings.push(booking)
    return booking
  }

  async update(id: string, input: UpdateBookingInput): Promise<Booking> {
    const current = this.bookings.find((item) => item.id === id)
    if (!current) {
      throw new ApiError(404, 'NOT_FOUND', 'Бронь не найдена')
    }

    const updated = {
      ...current,
      ...input,
      title: (input.title ?? current.title).trim(),
    }
    this.bookings = this.bookings.map((item) => (item.id === id ? updated : item))
    return updated
  }

  async delete(id: string): Promise<void> {
    if (this.deleteError) {
      throw this.deleteError
    }
    this.bookings = this.bookings.filter((item) => item.id !== id)
  }
}

function unavailableSlotClass(): string {
  const className = gridStyles.slotUnavailable
  if (!className) {
    throw new Error('Не найден класс недоступного слота')
  }
  return className
}

function pickerDayClass(name: 'pickerDayToday' | 'pickerDaySelected'): string {
  const className = headerStyles[name]
  if (!className) {
    throw new Error(`Не найден класс ${name}`)
  }
  return className
}

function modalClass(name: 'closeButton' | 'primary'): string {
  const className = modalStyles[name]
  if (!className) {
    throw new Error(`Не найден класс ${name}`)
  }
  return className
}

function backdropAlpha(relativeCssPath: string): number {
  const cssPath = join(dirname(fileURLToPath(import.meta.url)), relativeCssPath)
  const css = readFileSync(cssPath, 'utf8')
  const match = css.match(
    /\.backdrop\s*\{[^}]*background:\s*rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/,
  )
  const alpha = match?.[1]
  if (!alpha) {
    throw new Error(`Не найден цвет оверлея в ${relativeCssPath}`)
  }
  return Number(alpha)
}

function renderPage(api = new FakeApi()) {
  const store = new CalendarStore({ api, now: () => now })
  render(
    <StoreProvider store={store}>
      <DayPage />
    </StoreProvider>,
  )
  return { store, api }
}

describe('DayPage', () => {
  it('shows today, hourly slots and an empty day', async () => {
    renderPage()

    expect(await screen.findByText('На этот день броней нет')).toBeInTheDocument()
    expect(screen.getByText('21 декабря 2026 г.')).toBeInTheDocument()
    expect(screen.getByText('понедельник')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '09:00–10:00' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '17:00–18:00' })).toBeInTheDocument()
  })

  it('moves one day backward and forward from the calendar controls', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('На этот день броней нет')

    const previousDay = screen.getByRole('button', { name: 'Предыдущий день' })
    const nextDay = screen.getByRole('button', { name: 'Следующий день' })
    const datePicker = screen.getByRole('button', { name: 'Выбор даты' })

    expect(previousDay.compareDocumentPosition(datePicker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(datePicker.compareDocumentPosition(nextDay) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    await user.click(nextDay)
    expect(await screen.findByText('22 декабря 2026 г.')).toBeInTheDocument()
    expect(screen.getByText('вторник')).toBeInTheDocument()

    await user.click(previousDay)
    expect(await screen.findByText('21 декабря 2026 г.')).toBeInTheDocument()
    expect(screen.getByText('понедельник')).toBeInTheDocument()
  })

  it('opens the date picker from a calendar button and changes the day', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('На этот день броней нет')

    expect(screen.queryByRole('dialog', { name: 'Выбор даты' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Выбор даты' }))

    const picker = screen.getByRole('dialog', { name: 'Выбор даты' })
    expect(picker).toBeInTheDocument()
    expect(picker.className).toMatch(/pickerPopover/)

    await user.click(screen.getByRole('button', { name: '22 декабря 2026 г.' }))

    expect(await screen.findByText('22 декабря 2026 г.')).toBeInTheDocument()
    expect(screen.getByText('вторник')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Выбор даты' })).not.toBeInTheDocument()
  })

  it('highlights today in the date picker when another day is selected', async () => {
    const user = userEvent.setup()
    const { store } = renderPage()
    await screen.findByText('На этот день броней нет')

    await store.selectDate('2026-12-22')
    expect(await screen.findByText('22 декабря 2026 г.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Выбор даты' }))

    const todayClass = pickerDayClass('pickerDayToday')
    const selectedClass = pickerDayClass('pickerDaySelected')
    const todayButton = screen.getByRole('button', { name: '21 декабря 2026 г.' })
    const selectedButton = screen.getByRole('button', { name: '22 декабря 2026 г.' })

    expect(todayButton).toHaveClass(todayClass)
    expect(todayButton).not.toHaveClass(selectedClass)
    expect(todayButton).toHaveAttribute('aria-current', 'date')
    expect(selectedButton).toHaveClass(selectedClass)
    expect(selectedButton).not.toHaveClass(todayClass)
  })

  it('opens a create form with the nearest allowed start', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('На этот день броней нет')

    await user.click(screen.getByRole('button', { name: '10:00–11:00' }))

    expect(screen.getByRole('dialog', { name: 'Новая бронь' })).toBeInTheDocument()
    expect(screen.getByLabelText('Время начала')).toHaveValue('10:15')
    expect(screen.getByLabelText('Время окончания')).toHaveValue('11:15')
  })

  it('closes the booking modal from a corner cross and uses a green save button', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('На этот день броней нет')

    await user.click(screen.getByRole('button', { name: '11:00–12:00' }))

    const closeButton = screen.getByRole('button', { name: 'Закрыть' })
    const saveButton = screen.getByRole('button', { name: 'Сохранить' })

    expect(closeButton).toHaveClass(modalClass('closeButton'))
    expect(closeButton).toHaveTextContent('')
    expect(saveButton).toHaveClass(modalClass('primary'))

    await user.click(closeButton)
    expect(screen.queryByRole('dialog', { name: 'Новая бронь' })).not.toBeInTheDocument()
  })

  it('shows a booking block and opens it for editing', async () => {
    const user = userEvent.setup()
    const api = new FakeApi()
    api.bookings = [
      {
        id: 'booking-1',
        date: '2026-12-21',
        start: '11:00',
        end: '12:30',
        title: 'Синк',
      },
    ]
    renderPage(api)

    await user.click(await screen.findByRole('button', { name: 'Синк, 11:00–12:30' }))

    expect(screen.getByRole('dialog', { name: 'Редактирование брони' })).toBeInTheDocument()
    expect(screen.getByLabelText('Название')).toHaveValue('Синк')
  })

  it('keeps the day visible and offers retry when loading fails', async () => {
    const user = userEvent.setup()
    const api = new FakeApi()
    api.listError = new ApiError(409, 'RANDOM_CONFLICT', 'Не удалось загрузить день')
    renderPage(api)

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить день')
    expect(screen.getByText('21 декабря 2026 г.')).toBeInTheDocument()

    api.listError = null
    await user.click(screen.getByRole('button', { name: 'Повторить' }))
    expect(await screen.findByText('На этот день броней нет')).toBeInTheDocument()
  })

  it('uses a default cursor on slots that cannot start a booking', async () => {
    const { store } = renderPage()
    await screen.findByText('На этот день броней нет')

    const unavailableClass = unavailableSlotClass()

    expect(screen.getByRole('button', { name: '09:00–10:00' })).toHaveClass(unavailableClass)
    expect(screen.getByRole('button', { name: '10:00–11:00' })).not.toHaveClass(unavailableClass)

    await store.selectDate('2026-12-19')
    expect(await screen.findByText('19 декабря 2026 г.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '10:00–11:00' })).toHaveClass(unavailableClass)

    await store.selectDate('2026-12-22')
    expect(await screen.findByText('22 декабря 2026 г.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '09:00–10:00' })).not.toHaveClass(unavailableClass)
  })

  it('ignores slot clicks on a weekend', async () => {
    const user = userEvent.setup()
    const { store } = renderPage()
    await store.selectDate('2026-12-19')

    expect(await screen.findByText('19 декабря 2026 г.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '10:00–11:00' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Создание брони недоступно в выходной')).not.toBeInTheDocument()
  })

  it('ignores clicks on slots that cannot start a booking', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('На этот день броней нет')

    await user.click(screen.getByRole('button', { name: '09:00–10:00' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Создание из этого слота недоступно')).not.toBeInTheDocument()
  })

  it('creates a booking from the form and shows it on the grid', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('На этот день броней нет')

    await user.click(screen.getByRole('button', { name: '11:00–12:00' }))
    await user.type(screen.getByLabelText('Название'), 'Синк')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(await screen.findByRole('button', { name: 'Синк, 11:00–12:00' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Новая бронь' })).not.toBeInTheDocument()
    expect(screen.queryByText('На этот день броней нет')).not.toBeInTheDocument()
  })

  it('shows a validation error and does not save an empty title', async () => {
    const user = userEvent.setup()
    const { api } = renderPage()
    await screen.findByText('На этот день броней нет')

    await user.click(screen.getByRole('button', { name: '11:00–12:00' }))
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(screen.getByRole('dialog', { name: 'Новая бронь' })).toBeInTheDocument()
    expect(screen.getByText('Название обязательно')).toBeInTheDocument()
    expect(api.bookings).toHaveLength(0)
  })

  it('edits booking title and time and updates the grid', async () => {
    const user = userEvent.setup()
    const api = new FakeApi()
    api.bookings = [
      {
        id: 'booking-1',
        date: '2026-12-21',
        start: '11:00',
        end: '12:00',
        title: 'Синк',
      },
    ]
    renderPage(api)

    await user.click(await screen.findByRole('button', { name: 'Синк, 11:00–12:00' }))
    await user.clear(screen.getByLabelText('Название'))
    await user.type(screen.getByLabelText('Название'), 'Планёрка')
    fireEvent.change(screen.getByLabelText('Время начала'), { target: { value: '13:00' } })
    fireEvent.change(screen.getByLabelText('Время окончания'), { target: { value: '14:00' } })
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(await screen.findByRole('button', { name: 'Планёрка, 13:00–14:00' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Синк, 11:00–12:00' })).not.toBeInTheDocument()
  })

  it('saves a new title for a booking that has already started', async () => {
    const user = userEvent.setup()
    const api = new FakeApi()
    api.bookings = [
      {
        id: 'booking-1',
        date: '2026-12-21',
        start: '09:00',
        end: '10:00',
        title: 'Синк',
      },
    ]
    renderPage(api)

    await user.click(await screen.findByRole('button', { name: 'Синк, 09:00–10:00' }))
    await user.clear(screen.getByLabelText('Название'))
    await user.type(screen.getByLabelText('Название'), 'Ретро')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(await screen.findByRole('button', { name: 'Ретро, 09:00–10:00' })).toBeInTheDocument()
  })

  it('deletes a booking only after confirmation', async () => {
    const user = userEvent.setup()
    const api = new FakeApi()
    api.bookings = [
      {
        id: 'booking-1',
        date: '2026-12-21',
        start: '11:00',
        end: '12:00',
        title: 'Синк',
      },
    ]
    renderPage(api)

    await user.click(await screen.findByRole('button', { name: 'Синк, 11:00–12:00' }))
    await user.click(screen.getByRole('button', { name: 'Удалить' }))

    expect(screen.getByRole('dialog', { name: 'Удалить бронь?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Синк, 11:00–12:00' })).toBeInTheDocument()
    expect(backdropAlpha('../ConfirmDialog/ConfirmDialog.module.css')).toBeGreaterThan(
      backdropAlpha('../BookingModal/BookingModal.module.css'),
    )

    await user.click(screen.getByRole('button', { name: 'Отмена' }))
    expect(screen.queryByRole('dialog', { name: 'Удалить бронь?' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Редактирование брони' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Удалить' }))
    await user.click(screen.getByRole('button', { name: 'Удалить бронь' }))

    expect(await screen.findByText('На этот день броней нет')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Синк, 11:00–12:00' })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the form open and draft after a save conflict', async () => {
    const user = userEvent.setup()
    const api = new FakeApi()
    api.createError = new ApiError(409, 'RANDOM_CONFLICT', 'Слот уже занят')
    renderPage(api)
    await screen.findByText('На этот день броней нет')

    await user.click(screen.getByRole('button', { name: '11:00–12:00' }))
    await user.type(screen.getByLabelText('Название'), 'Синк')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(await screen.findByText('Слот уже занят')).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Новая бронь' })).toBeInTheDocument()
    expect(screen.getByLabelText('Название')).toHaveValue('Синк')
    expect(screen.getByLabelText('Время начала')).toHaveValue('11:00')
  })
})
