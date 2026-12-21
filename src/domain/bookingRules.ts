import type { Booking } from './booking'
import {
  compareIsoDates,
  formatTime,
  getLocalNowParts,
  isWeekendDate,
  parseIsoDate,
  parseTimeToMinutes,
} from './time'

export const WORKDAY_START_MINUTES = 9 * 60
export const WORKDAY_END_MINUTES = 18 * 60
export const MIN_DURATION_MINUTES = 30
export const MAX_DURATION_MINUTES = 120

export type BookingDraft = {
  date: string
  start: string
  end: string
  title: string
}

export type ValidationErrorCode =
  | 'INVALID_DATE'
  | 'INVALID_TIME'
  | 'TITLE_REQUIRED'
  | 'START_NOT_BEFORE_END'
  | 'OUT_OF_WORKING_HOURS'
  | 'DURATION_TOO_SHORT'
  | 'DURATION_TOO_LONG'
  | 'WEEKEND'
  | 'PAST_DATE'
  | 'PAST_TIME'
  | 'OVERLAP'

export type ValidationSuccess = {
  ok: true
  title: string
}

export type ValidationFailure = {
  ok: false
  code: ValidationErrorCode
  message: string
}

export type ValidationResult = ValidationSuccess | ValidationFailure

const ERROR_MESSAGES: Record<ValidationErrorCode, string> = {
  INVALID_DATE: 'Укажите корректную дату',
  INVALID_TIME: 'Укажите корректное время',
  TITLE_REQUIRED: 'Название обязательно',
  START_NOT_BEFORE_END: 'Время начала должно быть раньше окончания',
  OUT_OF_WORKING_HOURS: 'Бронь должна быть в пределах 09:00–18:00',
  DURATION_TOO_SHORT: 'Минимальная длительность брони — 30 минут',
  DURATION_TOO_LONG: 'Максимальная длительность брони — 2 часа',
  WEEKEND: 'Бронирование доступно только в будни',
  PAST_DATE: 'Нельзя сохранить бронь на прошедшую дату',
  PAST_TIME: 'Нельзя сохранить бронь на прошедшее время',
  OVERLAP: 'Это время уже занято другой бронью',
}

function fail(code: ValidationErrorCode): ValidationFailure {
  return { ok: false, code, message: ERROR_MESSAGES[code] }
}

function keepsOriginalSchedule(
  draft: BookingDraft,
  currentBooking: Booking | undefined,
): boolean {
  return (
    currentBooking !== undefined &&
    draft.date === currentBooking.date &&
    draft.start === currentBooking.start &&
    draft.end === currentBooking.end
  )
}

export function intervalsOverlap(
  left: { start: string; end: string },
  right: { start: string; end: string },
): boolean {
  const leftStart = parseTimeToMinutes(left.start)
  const leftEnd = parseTimeToMinutes(left.end)
  const rightStart = parseTimeToMinutes(right.start)
  const rightEnd = parseTimeToMinutes(right.end)

  if (
    leftStart === null ||
    leftEnd === null ||
    rightStart === null ||
    rightEnd === null
  ) {
    return false
  }

  return leftStart < rightEnd && rightStart < leftEnd
}

export function canCreateOnDate(date: string, now: Date): boolean {
  if (!parseIsoDate(date) || isWeekendDate(date)) {
    return false
  }

  return compareIsoDates(date, getLocalNowParts(now).date) >= 0
}

export function validateBooking(params: {
  draft: BookingDraft
  existing: Booking[]
  now: Date
  currentBooking?: Booking
}): ValidationResult {
  const { draft, existing, now, currentBooking } = params
  const title = draft.title.trim()

  if (!parseIsoDate(draft.date)) {
    return fail('INVALID_DATE')
  }

  const startMinutes = parseTimeToMinutes(draft.start)
  const endMinutes = parseTimeToMinutes(draft.end)
  if (startMinutes === null || endMinutes === null) {
    return fail('INVALID_TIME')
  }

  if (title.length === 0) {
    return fail('TITLE_REQUIRED')
  }

  if (startMinutes >= endMinutes) {
    return fail('START_NOT_BEFORE_END')
  }

  if (
    startMinutes < WORKDAY_START_MINUTES ||
    endMinutes > WORKDAY_END_MINUTES
  ) {
    return fail('OUT_OF_WORKING_HOURS')
  }

  const duration = endMinutes - startMinutes
  if (duration < MIN_DURATION_MINUTES) {
    return fail('DURATION_TOO_SHORT')
  }
  if (duration > MAX_DURATION_MINUTES) {
    return fail('DURATION_TOO_LONG')
  }

  const unchangedSchedule = keepsOriginalSchedule(draft, currentBooking)
  if (!unchangedSchedule) {
    if (isWeekendDate(draft.date)) {
      return fail('WEEKEND')
    }

    const nowParts = getLocalNowParts(now)
    const dateComparison = compareIsoDates(draft.date, nowParts.date)
    if (dateComparison < 0) {
      return fail('PAST_DATE')
    }

    if (dateComparison === 0) {
      const nowMinutes = parseTimeToMinutes(nowParts.time)
      if (nowMinutes !== null && startMinutes < nowMinutes) {
        return fail('PAST_TIME')
      }
    }
  }

  const hasOverlap = existing.some((booking) => {
    if (currentBooking && booking.id === currentBooking.id) {
      return false
    }
    if (booking.date !== draft.date) {
      return false
    }
    return intervalsOverlap(draft, booking)
  })

  if (hasOverlap) {
    return fail('OVERLAP')
  }

  return { ok: true, title }
}

export function getNearestAllowedDayStart(params: {
  date: string
  now: Date
}): string | null {
  const { date, now } = params

  if (!canCreateOnDate(date, now)) {
    return null
  }

  const nowParts = getLocalNowParts(now)
  let nearestMinutes = WORKDAY_START_MINUTES

  if (date === nowParts.date) {
    const nowMinutes = parseTimeToMinutes(nowParts.time)
    if (nowMinutes === null) {
      return null
    }
    nearestMinutes = Math.max(WORKDAY_START_MINUTES, nowMinutes)
  }

  if (WORKDAY_END_MINUTES - nearestMinutes < MIN_DURATION_MINUTES) {
    return null
  }

  return formatTime(nearestMinutes)
}

export function getNearestAllowedSlotStart(params: {
  date: string
  slotStart: string
  slotEnd: string
  now: Date
}): string | null {
  const { date, slotStart, slotEnd, now } = params

  if (!canCreateOnDate(date, now)) {
    return null
  }

  const slotStartMinutes = parseTimeToMinutes(slotStart)
  const slotEndMinutes = parseTimeToMinutes(slotEnd)
  if (slotStartMinutes === null || slotEndMinutes === null) {
    return null
  }

  const nowParts = getLocalNowParts(now)
  let nearestMinutes = slotStartMinutes

  if (date === nowParts.date) {
    const nowMinutes = parseTimeToMinutes(nowParts.time)
    if (nowMinutes === null || nowMinutes >= slotEndMinutes) {
      return null
    }
    nearestMinutes = Math.max(slotStartMinutes, nowMinutes)
  }

  if (WORKDAY_END_MINUTES - nearestMinutes < MIN_DURATION_MINUTES) {
    return null
  }

  return formatTime(nearestMinutes)
}

export function getSlotDefaultInterval(start: string): {
  start: string
  end: string
} {
  const startMinutes = parseTimeToMinutes(start)
  if (startMinutes === null) {
    return { start, end: start }
  }

  const endMinutes = Math.min(
    startMinutes + 60,
    WORKDAY_END_MINUTES,
    startMinutes + MAX_DURATION_MINUTES,
  )

  return {
    start,
    end: formatTime(endMinutes),
  }
}
