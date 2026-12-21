import type { Booking } from '../domain/booking'

export const BOOKINGS_STORAGE_KEY = 'maddevs.bookings'

export type KeyValueStorage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function isBooking(value: unknown): value is Booking {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.date === 'string' &&
    typeof candidate.start === 'string' &&
    typeof candidate.end === 'string' &&
    typeof candidate.title === 'string'
  )
}

function parseBookings(raw: string | null): Booking[] {
  if (raw === null) {
    return []
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every(isBooking)) {
      return []
    }
    return parsed
  } catch {
    return []
  }
}

export class BookingRepository {
  private readonly storage: KeyValueStorage
  private bookings: Booking[]

  constructor(storage: KeyValueStorage) {
    this.storage = storage
    this.bookings = parseBookings(storage.getItem(BOOKINGS_STORAGE_KEY))
  }

  getAll(): Booking[] {
    this.bookings = parseBookings(this.storage.getItem(BOOKINGS_STORAGE_KEY))
    return this.bookings.map((booking) => ({ ...booking }))
  }

  saveAll(bookings: Booking[]): void {
    this.bookings = bookings.map((booking) => ({ ...booking }))
    this.storage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(this.bookings))
  }
}
