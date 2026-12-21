import { makeAutoObservable, runInAction } from 'mobx'
import { ApiError } from '../api/apiError'
import type { BookingsApi } from '../api/bookingsApi'
import type { Booking } from '../domain/booking'
import { validateBooking } from '../domain/bookingRules'
import type { CalendarStore } from './CalendarStore'
import { getErrorMessage } from './getErrorMessage'

export type BookingDraftFields = {
  title: string
  date: string
  start: string
  end: string
}

export class BookingFormStore {
  draft: BookingDraftFields = {
    title: '',
    date: '',
    start: '',
    end: '',
  }
  validationMessage: string | null = null
  serverMessage: string | null = null
  submitStatus: 'idle' | 'submitting' = 'idle'
  mode: 'create' | 'edit' = 'create'
  editingBooking: Booking | null = null

  private readonly api: BookingsApi
  private readonly calendar: CalendarStore
  private readonly now: () => Date

  constructor(options: {
    api: BookingsApi
    calendar: CalendarStore
    now: () => Date
  }) {
    this.api = options.api
    this.calendar = options.calendar
    this.now = options.now
    makeAutoObservable(this)
  }

  openCreate(draft: BookingDraftFields): void {
    this.mode = 'create'
    this.editingBooking = null
    this.draft = { ...draft }
    this.validationMessage = null
    this.serverMessage = null
    this.submitStatus = 'idle'
  }

  openEdit(booking: Booking): void {
    this.mode = 'edit'
    this.editingBooking = booking
    this.draft = {
      title: booking.title,
      date: booking.date,
      start: booking.start,
      end: booking.end,
    }
    this.validationMessage = null
    this.serverMessage = null
    this.submitStatus = 'idle'
  }

  setField(field: keyof BookingDraftFields, value: string): void {
    this.draft[field] = value
    this.validationMessage = null
    this.serverMessage = null
  }

  async submit(): Promise<void> {
    if (this.submitStatus === 'submitting') {
      return
    }

    const validation = validateBooking({
      draft: this.draft,
      existing: this.calendar.bookings,
      now: this.now(),
      currentBooking: this.editingBooking ?? undefined,
    })

    if (!validation.ok) {
      this.validationMessage = validation.message
      return
    }

    this.submitStatus = 'submitting'
    this.serverMessage = null

    try {
      if (this.mode === 'create') {
        await this.api.create({
          ...this.draft,
          title: validation.title,
        })
      } else if (this.editingBooking) {
        await this.api.update(this.editingBooking.id, {
          ...this.draft,
          title: validation.title,
        })
      }

      await this.calendar.loadDay()
      runInAction(() => {
        this.submitStatus = 'idle'
        this.calendar.closeModal()
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        await this.calendar.loadDay()
      }

      runInAction(() => {
        this.serverMessage = getErrorMessage(error)
        this.submitStatus = 'idle'
      })
    }
  }
}
