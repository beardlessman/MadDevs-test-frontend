import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/apiError'
import type { BookingsApi } from '../api/bookingsApi'
import type { Booking, CreateBookingInput, UpdateBookingInput } from '../api/types'
import { BookingFormStore } from './BookingFormStore'
import { CalendarStore } from './CalendarStore'

const now = new Date(2026, 11, 21, 10, 15, 0)

class FakeApi implements BookingsApi {
  bookings: Booking[] = []
  createError: Error | null = null
  createCalls = 0
  updateCalls = 0

  async listByDate(date: string): Promise<Booking[]> {
    return this.bookings.filter((item) => item.date === date)
  }

  async create(input: CreateBookingInput): Promise<Booking> {
    this.createCalls += 1
    if (this.createError) {
      throw this.createError
    }

    const booking: Booking = {
      id: 'booking-1',
      ...input,
      title: input.title.trim(),
    }
    this.bookings.push(booking)
    return booking
  }

  async update(id: string, input: UpdateBookingInput): Promise<Booking> {
    this.updateCalls += 1
    const current = this.bookings.find((item) => item.id === id)
    if (!current) {
      throw new ApiError(404, 'NOT_FOUND', 'Бронь не найдена')
    }

    const updated = { ...current, ...input, title: (input.title ?? current.title).trim() }
    this.bookings = this.bookings.map((item) => (item.id === id ? updated : item))
    return updated
  }

  async delete(id: string): Promise<void> {
    this.bookings = this.bookings.filter((item) => item.id !== id)
  }
}

function createStores(api = new FakeApi()) {
  const calendar = new CalendarStore({
    api,
    now: () => now,
  })
  const form = new BookingFormStore({
    api,
    calendar,
    now: () => now,
  })
  calendar.attachForm(form)
  return { api, calendar, form }
}

describe('BookingFormStore', () => {
  it('does not submit an invalid draft and keeps field values', async () => {
    const { api, calendar, form } = createStores()
    calendar.openCreateFromSlot('11:00', '12:00')
    form.setField('title', '   ')

    await form.submit()

    expect(api.createCalls).toBe(0)
    expect(form.validationMessage).toBe('Название обязательно')
    expect(form.draft.start).toBe('11:00')
    expect(calendar.modal).toEqual({ type: 'create' })
  })

  it('creates a booking, reloads the day and closes the modal', async () => {
    const { api, calendar, form } = createStores()
    calendar.openCreateFromSlot('11:00', '12:00')
    form.setField('title', 'Синк')

    await form.submit()

    expect(api.createCalls).toBe(1)
    expect(calendar.modal).toBeNull()
    expect(calendar.bookings).toHaveLength(1)
    expect(calendar.status).toBe('ready')
  })

  it('keeps draft and reloads the day after 409', async () => {
    const api = new FakeApi()
    api.bookings = [
      {
        id: 'booking-other',
        date: '2026-12-21',
        start: '13:00',
        end: '14:00',
        title: 'Чужая',
      },
    ]
    api.createError = new ApiError(409, 'RANDOM_CONFLICT', 'Слот уже занят')
    const { calendar, form } = createStores(api)
    await calendar.loadDay()
    calendar.openCreateFromSlot('11:00', '12:00')
    form.setField('title', 'Синк')

    await form.submit()

    expect(calendar.modal).toEqual({ type: 'create' })
    expect(form.draft).toEqual({
      title: 'Синк',
      date: '2026-12-21',
      start: '11:00',
      end: '12:00',
    })
    expect(form.serverMessage).toBe('Слот уже занят')
    expect(calendar.bookings).toEqual(api.bookings)
    expect(form.submitStatus).toBe('idle')
  })

  it('blocks repeated submit while a request is in flight', async () => {
    const api = new FakeApi()
    let release: (() => void) | undefined
    api.create = async (input) => {
      api.createCalls += 1
      await new Promise<void>((resolve) => {
        release = resolve
      })
      const booking: Booking = { id: 'booking-1', ...input }
      api.bookings.push(booking)
      return booking
    }

    const { calendar, form } = createStores(api)
    calendar.openCreateFromSlot('11:00', '12:00')
    form.setField('title', 'Синк')

    const first = form.submit()
    await form.submit()
    expect(api.createCalls).toBe(1)
    expect(form.submitStatus).toBe('submitting')

    release?.()
    await first
    expect(form.submitStatus).toBe('idle')
  })
})
