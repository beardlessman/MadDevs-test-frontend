import type { Booking, CreateBookingInput, UpdateBookingInput } from './types'

export interface BookingsApi {
  listByDate(date: string): Promise<Booking[]>
  create(input: CreateBookingInput): Promise<Booking>
  update(id: string, input: UpdateBookingInput): Promise<Booking>
  delete(id: string): Promise<void>
}
