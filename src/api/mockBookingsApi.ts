import { validateBooking } from '../domain/bookingRules'
import { parseIsoDate } from '../domain/time'
import { ApiError } from './apiError'
import type { BookingRepository } from './bookingRepository'
import type { BookingsApi } from './bookingsApi'
import type { Booking, CreateBookingInput, UpdateBookingInput } from './types'

const RANDOM_CONFLICT_PROBABILITY = 0.25
const DEFAULT_DELAY_MS = 200

export type MockBookingsApiOptions = {
  repository: BookingRepository
  now?: () => Date
  random?: () => number
  delayMs?: number
  createId?: () => string
}

function wait(delayMs: number): Promise<void> {
  if (delayMs <= 0) {
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    setTimeout(resolve, delayMs)
  })
}

function sortByStart(bookings: Booking[]): Booking[] {
  return [...bookings].sort((left, right) => left.start.localeCompare(right.start))
}

export class MockBookingsApi implements BookingsApi {
  private readonly repository: BookingRepository
  private readonly now: () => Date
  private readonly random: () => number
  private readonly delayMs: number
  private readonly createId: () => string

  constructor(options: MockBookingsApiOptions) {
    this.repository = options.repository
    this.now = options.now ?? (() => new Date())
    this.random = options.random ?? Math.random
    this.delayMs = options.delayMs ?? DEFAULT_DELAY_MS
    this.createId = options.createId ?? (() => crypto.randomUUID())
  }

  async listByDate(date: string): Promise<Booking[]> {
    await this.simulateNetwork()
    this.throwIfRandomConflict()

    if (!parseIsoDate(date)) {
      throw new ApiError(400, 'INVALID_DATE', 'Укажите корректную дату')
    }

    return sortByStart(
      this.repository.getAll().filter((booking) => booking.date === date),
    )
  }

  async create(input: CreateBookingInput): Promise<Booking> {
    await this.simulateNetwork()
    this.throwIfRandomConflict()

    const existing = this.repository.getAll()
    const validation = validateBooking({
      draft: input,
      existing,
      now: this.now(),
    })

    if (!validation.ok) {
      throw this.toApiError(validation.code, validation.message)
    }

    const booking: Booking = {
      id: this.createId(),
      date: input.date,
      start: input.start,
      end: input.end,
      title: validation.title,
    }

    this.repository.saveAll([...existing, booking])
    return { ...booking }
  }

  async update(id: string, input: UpdateBookingInput): Promise<Booking> {
    await this.simulateNetwork()
    this.throwIfRandomConflict()

    const existing = this.repository.getAll()
    const currentBooking = existing.find((booking) => booking.id === id)
    if (!currentBooking) {
      throw new ApiError(404, 'NOT_FOUND', 'Бронь не найдена')
    }

    const draft = {
      date: input.date ?? currentBooking.date,
      start: input.start ?? currentBooking.start,
      end: input.end ?? currentBooking.end,
      title: input.title ?? currentBooking.title,
    }

    const validation = validateBooking({
      draft,
      existing,
      now: this.now(),
      currentBooking,
    })

    if (!validation.ok) {
      throw this.toApiError(validation.code, validation.message)
    }

    const updated: Booking = {
      id,
      date: draft.date,
      start: draft.start,
      end: draft.end,
      title: validation.title,
    }

    this.repository.saveAll(
      existing.map((booking) => (booking.id === id ? updated : booking)),
    )
    return { ...updated }
  }

  async delete(id: string): Promise<void> {
    await this.simulateNetwork()
    this.throwIfRandomConflict()

    const existing = this.repository.getAll()
    const currentBooking = existing.find((booking) => booking.id === id)
    if (!currentBooking) {
      throw new ApiError(404, 'NOT_FOUND', 'Бронь не найдена')
    }

    this.repository.saveAll(existing.filter((booking) => booking.id !== id))
  }

  private async simulateNetwork(): Promise<void> {
    await wait(this.delayMs)
  }

  private throwIfRandomConflict(): void {
    if (this.random() < RANDOM_CONFLICT_PROBABILITY) {
      throw new ApiError(
        409,
        'RANDOM_CONFLICT',
        'Не удалось сохранить изменения из-за конфликта. Попробуйте ещё раз.',
      )
    }
  }

  private toApiError(code: string, message: string): ApiError {
    if (code === 'OVERLAP') {
      return new ApiError(409, code, message)
    }

    return new ApiError(400, code, message)
  }
}
