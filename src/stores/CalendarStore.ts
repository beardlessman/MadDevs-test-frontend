import { makeAutoObservable, runInAction } from 'mobx'
import type { BookingsApi } from '../api/bookingsApi'
import type { Booking } from '../domain/booking'
import {
  canCreateOnDate,
  getNearestAllowedDayStart,
  getNearestAllowedSlotStart,
  getSlotDefaultInterval,
} from '../domain/bookingRules'
import {
  compareIsoDates,
  formatIsoDate,
  isWeekendDate,
} from '../domain/time'
import { BookingFormStore } from './BookingFormStore'
import { getErrorMessage } from './getErrorMessage'

export type CalendarStatus = 'idle' | 'loading' | 'error' | 'ready'

export type CalendarModal =
  | { type: 'create' }
  | { type: 'edit'; bookingId: string }
  | null

const CLOCK_INTERVAL_MS = 60_000

export class CalendarStore {
  selectedDate: string
  bookings: Booking[] = []
  status: CalendarStatus = 'idle'
  errorMessage: string | null = null
  now: Date
  modal: CalendarModal = null
  pendingDelete: Booking | null = null
  deleteErrorMessage: string | null = null
  createBlockedReason: string | null = null
  createPrompt: string | null = null
  form: BookingFormStore

  private readonly api: BookingsApi
  private readonly clock: () => Date
  private clockTimer: ReturnType<typeof setInterval> | null = null
  private loadRequestId = 0

  constructor(options: { api: BookingsApi; now: () => Date }) {
    this.api = options.api
    this.clock = options.now
    this.now = options.now()
    this.selectedDate = formatIsoDate(this.now)
    this.createBlockedReason = this.getDateCreateBlockedReason()
    this.form = new BookingFormStore({
      api: options.api,
      calendar: this,
      now: options.now,
    })

    makeAutoObservable(this)
  }

  attachForm(form: BookingFormStore): void {
    this.form = form
  }

  async loadDay(): Promise<void> {
    const requestId = ++this.loadRequestId
    const date = this.selectedDate
    this.status = 'loading'
    this.errorMessage = null
    this.createBlockedReason = this.getDateCreateBlockedReason()

    try {
      const bookings = await this.api.listByDate(date)
      runInAction(() => {
        if (requestId !== this.loadRequestId || this.selectedDate !== date) {
          return
        }
        this.bookings = bookings
        this.status = 'ready'
      })
    } catch (error) {
      runInAction(() => {
        if (requestId !== this.loadRequestId || this.selectedDate !== date) {
          return
        }
        this.status = 'error'
        this.errorMessage = getErrorMessage(error)
      })
    }
  }

  async selectDate(date: string): Promise<void> {
    this.selectedDate = date
    this.createBlockedReason = this.getDateCreateBlockedReason()
    this.createPrompt = null
    await this.loadDay()
  }

  openCreate(): void {
    const nearestStart = getNearestAllowedDayStart({
      date: this.selectedDate,
      now: this.now,
    })

    if (!nearestStart) {
      this.createPrompt = `${this.getCreateBlockedReason()}. Выберите другой день.`
      return
    }

    const interval = getSlotDefaultInterval(nearestStart)
    this.createPrompt = null
    this.modal = { type: 'create' }
    this.form.openCreate({
      title: '',
      date: this.selectedDate,
      start: interval.start,
      end: interval.end,
    })
  }

  openCreateFromSlot(slotStart: string, slotEnd: string): void {
    this.createBlockedReason = null

    if (!canCreateOnDate(this.selectedDate, this.now)) {
      this.createBlockedReason = this.getCreateBlockedReason()
      return
    }

    const nearestStart = getNearestAllowedSlotStart({
      date: this.selectedDate,
      slotStart,
      slotEnd,
      now: this.now,
    })

    if (!nearestStart) {
      this.createBlockedReason = 'Создание из этого слота недоступно'
      return
    }

    const interval = getSlotDefaultInterval(nearestStart)
    this.modal = { type: 'create' }
    this.form.openCreate({
      title: '',
      date: this.selectedDate,
      start: interval.start,
      end: interval.end,
    })
  }

  openEdit(booking: Booking): void {
    this.modal = { type: 'edit', bookingId: booking.id }
    this.form.openEdit(booking)
  }

  closeModal(): void {
    if (this.form.submitStatus === 'submitting') {
      return
    }
    this.modal = null
  }

  requestDelete(booking: Booking): void {
    this.pendingDelete = booking
    this.deleteErrorMessage = null
  }

  cancelDelete(): void {
    this.pendingDelete = null
    this.deleteErrorMessage = null
  }

  async confirmDelete(): Promise<void> {
    if (!this.pendingDelete) {
      return
    }

    const bookingId = this.pendingDelete.id
    this.deleteErrorMessage = null

    try {
      await this.api.delete(bookingId)
      await this.loadDay()
      runInAction(() => {
        this.pendingDelete = null
        this.modal = null
      })
    } catch (error) {
      await this.loadDay()
      runInAction(() => {
        this.deleteErrorMessage = getErrorMessage(error)
      })
    }
  }

  startClock(): void {
    this.stopClock()
    this.tickClock()
    this.clockTimer = setInterval(() => {
      this.tickClock()
    }, CLOCK_INTERVAL_MS)
  }

  stopClock(): void {
    if (this.clockTimer !== null) {
      clearInterval(this.clockTimer)
      this.clockTimer = null
    }
  }

  private tickClock(): void {
    this.now = this.clock()
  }

  private getDateCreateBlockedReason(): string | null {
    if (canCreateOnDate(this.selectedDate, this.now)) {
      return null
    }

    return this.getCreateBlockedReason()
  }

  private getCreateBlockedReason(): string {
    if (isWeekendDate(this.selectedDate)) {
      return 'Создание брони недоступно в выходной'
    }

    if (compareIsoDates(this.selectedDate, formatIsoDate(this.now)) < 0) {
      return 'Создание брони недоступно на прошедшую дату'
    }

    return 'На этот день больше нельзя создать бронь'
  }
}
