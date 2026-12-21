import type { Booking } from '../domain/booking'

export type CreateBookingInput = {
  date: string
  start: string
  end: string
  title: string
}

export type UpdateBookingInput = {
  date?: string
  start?: string
  end?: string
  title?: string
}

export type { Booking }
