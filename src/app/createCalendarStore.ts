import { BookingRepository } from '../api/bookingRepository'
import { MockBookingsApi } from '../api/mockBookingsApi'
import { CalendarStore } from '../stores/CalendarStore'

export function createCalendarStore(now: () => Date = () => new Date()): CalendarStore {
  const repository = new BookingRepository(window.localStorage)
  const random = window.__BOOKINGS_RANDOM__ ?? Math.random

  return new CalendarStore({
    api: new MockBookingsApi({
      repository,
      now,
      random,
    }),
    now,
  })
}
