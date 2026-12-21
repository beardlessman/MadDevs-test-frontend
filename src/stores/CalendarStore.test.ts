import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/apiError'
import type { BookingsApi } from '../api/bookingsApi'
import type { Booking, CreateBookingInput, UpdateBookingInput } from '../api/types'
import { CalendarStore } from './CalendarStore'

const now = new Date(2026, 11, 21, 10, 15, 0)

const booking: Booking = {
  id: 'booking-1',
  date: '2026-12-21',
  start: '11:00',
  end: '12:00',
  title: 'Синк',
}

class FakeApi implements BookingsApi {
  bookings: Booking[] = []
  listError: Error | null = null
  listCalls: string[] = []

  async listByDate(date: string): Promise<Booking[]> {
    this.listCalls.push(date)
    if (this.listError) {
      throw this.listError
    }
    return this.bookings.filter((item) => item.date === date)
  }

  async create(_input: CreateBookingInput): Promise<Booking> {
    throw new Error('not used')
  }

  async update(_id: string, _input: UpdateBookingInput): Promise<Booking> {
    throw new Error('not used')
  }

  deleteError: Error | null = null

  async delete(id: string): Promise<void> {
    if (this.deleteError) {
      throw this.deleteError
    }
    this.bookings = this.bookings.filter((item) => item.id !== id)
  }
}

function createStore(api = new FakeApi()) {
  return {
    api,
    store: new CalendarStore({
      api,
      now: () => now,
    }),
  }
}

describe('CalendarStore', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts with today and idle status', () => {
    const { store } = createStore()

    expect(store.selectedDate).toBe('2026-12-21')
    expect(store.status).toBe('idle')
    expect(store.bookings).toEqual([])
  })

  it('loads bookings for the selected day', async () => {
    const api = new FakeApi()
    api.bookings = [booking]
    const { store } = createStore(api)

    const pending = store.loadDay()
    expect(store.status).toBe('loading')
    await pending

    expect(store.status).toBe('ready')
    expect(store.bookings).toEqual([booking])
  })

  it('keeps the selected date when loading fails and allows retry', async () => {
    const api = new FakeApi()
    api.listError = new ApiError(409, 'RANDOM_CONFLICT', 'Конфликт загрузки')
    const { store } = createStore(api)

    await store.selectDate('2026-12-22')

    expect(store.selectedDate).toBe('2026-12-22')
    expect(store.status).toBe('error')
    expect(store.errorMessage).toBe('Конфликт загрузки')

    api.listError = null
    api.bookings = [{ ...booking, date: '2026-12-22' }]
    await store.loadDay()

    expect(store.status).toBe('ready')
    expect(store.bookings).toHaveLength(1)
  })

  it('opens create modal from the book button with the nearest allowed day start', () => {
    const { store } = createStore()

    store.openCreate()

    expect(store.modal).toEqual({ type: 'create' })
    expect(store.form.draft).toEqual({
      title: '',
      date: '2026-12-21',
      start: '10:15',
      end: '11:15',
    })
    expect(store.createPrompt).toBeNull()
  })

  it('asks to choose another day when booking is unavailable', async () => {
    const { store } = createStore()
    await store.selectDate('2026-12-19')

    store.openCreate()

    expect(store.modal).toBeNull()
    expect(store.createPrompt).toBe(
      'Создание брони недоступно в выходной. Выберите другой день.',
    )
  })

  it('opens create modal with nearest allowed start for a partial slot', () => {
    const { store } = createStore()

    store.openCreateFromSlot('10:00', '11:00')

    expect(store.modal).toEqual({ type: 'create' })
    expect(store.form.draft).toEqual({
      title: '',
      date: '2026-12-21',
      start: '10:15',
      end: '11:15',
    })
  })

  it('does not open create modal on a weekend and stores the reason', async () => {
    const { store } = createStore()
    await store.selectDate('2026-12-19')

    expect(store.createBlockedReason).toBe(
      'Создание брони недоступно в выходной',
    )

    store.openCreateFromSlot('10:00', '11:00')

    expect(store.modal).toBeNull()
    expect(store.createBlockedReason).toBe(
      'Создание брони недоступно в выходной',
    )
  })

  it('opens edit modal for an existing booking', () => {
    const { store } = createStore()

    store.openEdit(booking)

    expect(store.modal).toEqual({ type: 'edit', bookingId: 'booking-1' })
    expect(store.form.draft).toEqual({
      title: 'Синк',
      date: '2026-12-21',
      start: '11:00',
      end: '12:00',
    })
  })

  it('deletes a booking only after confirmation', async () => {
    const api = new FakeApi()
    api.bookings = [booking]
    const { store } = createStore(api)
    await store.loadDay()

    store.requestDelete(booking)
    expect(store.pendingDelete).toEqual(booking)
    expect(api.bookings).toHaveLength(1)

    await store.confirmDelete()

    expect(store.pendingDelete).toBeNull()
    expect(store.bookings).toEqual([])
    expect(store.modal).toBeNull()
  })

  it('keeps the delete confirmation and shows an error when delete fails', async () => {
    const api = new FakeApi()
    api.bookings = [booking]
    api.deleteError = new ApiError(409, 'RANDOM_CONFLICT', 'Не удалось удалить бронь')
    const { store } = createStore(api)
    await store.loadDay()
    store.openEdit(booking)
    store.requestDelete(booking)

    await store.confirmDelete()

    expect(store.pendingDelete).toEqual(booking)
    expect(store.modal).toEqual({ type: 'edit', bookingId: 'booking-1' })
    expect(store.deleteErrorMessage).toBe('Не удалось удалить бронь')
    expect(store.bookings).toEqual([booking])
    expect(store.status).toBe('ready')
  })

  it('ignores a stale list response from a previously selected day', async () => {
    const api = new FakeApi()
    const pending = new Map<string, (bookings: Booking[]) => void>()
    api.listByDate = (date) =>
      new Promise((resolve) => {
        pending.set(date, resolve)
      })
    const { store } = createStore(api)

    const first = store.selectDate('2026-12-22')
    const second = store.selectDate('2026-12-23')

    pending.get('2026-12-23')?.([
      { ...booking, id: 'booking-23', date: '2026-12-23', title: 'Среда' },
    ])
    await second

    pending.get('2026-12-22')?.([
      { ...booking, id: 'booking-22', date: '2026-12-22', title: 'Вторник' },
    ])
    await first

    expect(store.selectedDate).toBe('2026-12-23')
    expect(store.status).toBe('ready')
    expect(store.bookings.map((item) => item.id)).toEqual(['booking-23'])
  })

  it('keeps the modal open while the form is submitting', async () => {
    const api = new FakeApi()
    let release: (() => void) | undefined
    api.create = (input) =>
      new Promise((resolve) => {
        release = () => {
          const created = { id: 'booking-1', ...input }
          api.bookings.push(created)
          resolve(created)
        }
      })
    const { store } = createStore(api)
    await store.loadDay()
    store.openCreateFromSlot('11:00', '12:00')
    store.form.setField('title', 'Синк')

    const submit = store.form.submit()
    store.closeModal()

    expect(store.modal).toEqual({ type: 'create' })

    release?.()
    await submit
    expect(store.modal).toBeNull()
  })

  it('loads bookings for the selected date', async () => {
    const api = new FakeApi()
    api.bookings = [
      booking,
      {
        ...booking,
        id: 'booking-2',
        date: '2026-12-22',
        title: 'Планёрка',
      },
    ]
    const { store } = createStore(api)

    await store.selectDate('2026-12-22')

    expect(store.selectedDate).toBe('2026-12-22')
    expect(store.bookings).toEqual([
      {
        ...booking,
        id: 'booking-2',
        date: '2026-12-22',
        title: 'Планёрка',
      },
    ])
  })

  it('updates current time every minute', () => {
    vi.useFakeTimers()
    let current = new Date(2026, 11, 21, 10, 15, 0)
    const store = new CalendarStore({
      api: new FakeApi(),
      now: () => current,
    })

    store.startClock()
    current = new Date(2026, 11, 21, 10, 16, 0)
    vi.advanceTimersByTime(60_000)

    expect(store.now.getHours()).toBe(10)
    expect(store.now.getMinutes()).toBe(16)

    store.stopClock()
  })
})
