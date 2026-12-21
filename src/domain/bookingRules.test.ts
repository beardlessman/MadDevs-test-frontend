import { describe, expect, it } from 'vitest'
import type { Booking } from './booking'
import {
  canCreateOnDate,
  getNearestAllowedDayStart,
  getNearestAllowedSlotStart,
  getSlotDefaultInterval,
  intervalsOverlap,
  validateBooking,
} from './bookingRules'

const weekdayNow = new Date(2026, 11, 21, 10, 15, 0)

const existingBooking: Booking = {
  id: 'booking-1',
  date: '2026-12-21',
  start: '11:00',
  end: '12:00',
  title: 'Планёрка',
}

describe('bookingRules', () => {
  it('accepts a valid weekday booking inside working hours', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '09:00',
        end: '10:00',
        title: '  Синк  ',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(result).toEqual({ ok: true, title: 'Синк' })
  })

  it('rejects empty title after trim', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '09:00',
        end: '10:00',
        title: '   ',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('TITLE_REQUIRED')
    }
  })

  it('rejects start that is not before end', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '11:00',
        end: '11:00',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('START_NOT_BEFORE_END')
    }
  })

  it('rejects duration shorter than 30 minutes', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '11:00',
        end: '11:29',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('DURATION_TOO_SHORT')
    }
  })

  it('rejects duration longer than 2 hours', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '11:00',
        end: '13:01',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('DURATION_TOO_LONG')
    }
  })

  it('rejects intervals outside 09:00-18:00', () => {
    const tooEarly = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '08:59',
        end: '10:00',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })
    const tooLate = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '17:30',
        end: '18:01',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(tooEarly.ok).toBe(false)
    expect(tooLate.ok).toBe(false)
    if (!tooEarly.ok) {
      expect(tooEarly.code).toBe('OUT_OF_WORKING_HOURS')
    }
    if (!tooLate.ok) {
      expect(tooLate.code).toBe('OUT_OF_WORKING_HOURS')
    }
  })

  it('treats touching bounds as non-overlapping', () => {
    expect(
      intervalsOverlap(
        { start: '10:00', end: '11:00' },
        { start: '11:00', end: '12:00' },
      ),
    ).toBe(false)
    expect(
      intervalsOverlap(
        { start: '10:00', end: '11:00' },
        { start: '10:30', end: '11:30' },
      ),
    ).toBe(true)
  })

  it('rejects overlapping bookings on the same date', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-21',
        start: '11:30',
        end: '12:30',
        title: 'Синк',
      },
      existing: [existingBooking],
      now: weekdayNow,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('OVERLAP')
    }
  })

  it('does not treat the edited booking as overlapping itself', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-21',
        start: '11:00',
        end: '12:00',
        title: 'Планёрка 2',
      },
      existing: [existingBooking],
      now: weekdayNow,
      currentBooking: existingBooking,
    })

    expect(result).toEqual({ ok: true, title: 'Планёрка 2' })
  })

  it('forbids creating a booking on a past date, weekend, or past time today', () => {
    const pastDate = validateBooking({
      draft: {
        date: '2026-12-18',
        start: '11:00',
        end: '12:00',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })
    const weekend = validateBooking({
      draft: {
        date: '2026-12-19',
        start: '11:00',
        end: '12:00',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })
    const pastTime = validateBooking({
      draft: {
        date: '2026-12-21',
        start: '10:00',
        end: '11:00',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(pastDate.ok).toBe(false)
    expect(weekend.ok).toBe(false)
    expect(pastTime.ok).toBe(false)
    if (!pastDate.ok) {
      expect(pastDate.code).toBe('PAST_DATE')
    }
    if (!weekend.ok) {
      expect(weekend.code).toBe('WEEKEND')
    }
    if (!pastTime.ok) {
      expect(pastTime.code).toBe('PAST_TIME')
    }
  })

  it('allows keeping original date and time of an already started booking', () => {
    const started: Booking = {
      id: 'booking-started',
      date: '2026-12-21',
      start: '09:00',
      end: '10:00',
      title: 'Старая',
    }

    const result = validateBooking({
      draft: {
        date: '2026-12-21',
        start: '09:00',
        end: '10:00',
        title: 'Новое название',
      },
      existing: [started],
      now: weekdayNow,
      currentBooking: started,
    })

    expect(result).toEqual({ ok: true, title: 'Новое название' })
  })

  it('rejects moving an already started booking to a new past start', () => {
    const started: Booking = {
      id: 'booking-started',
      date: '2026-12-21',
      start: '09:00',
      end: '10:00',
      title: 'Старая',
    }

    const result = validateBooking({
      draft: {
        date: '2026-12-21',
        start: '09:30',
        end: '10:30',
        title: 'Старая',
      },
      existing: [started],
      now: weekdayNow,
      currentBooking: started,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('PAST_TIME')
    }
  })

  it('allows editing a booking onto a future valid interval', () => {
    const started: Booking = {
      id: 'booking-started',
      date: '2026-12-21',
      start: '09:00',
      end: '10:00',
      title: 'Старая',
    }

    const result = validateBooking({
      draft: {
        date: '2026-12-22',
        start: '14:00',
        end: '15:00',
        title: 'Старая',
      },
      existing: [started],
      now: weekdayNow,
      currentBooking: started,
    })

    expect(result).toEqual({ ok: true, title: 'Старая' })
  })

  it('reports whether creation is allowed for a date', () => {
    expect(canCreateOnDate('2026-12-21', weekdayNow)).toBe(true)
    expect(canCreateOnDate('2026-12-18', weekdayNow)).toBe(false)
    expect(canCreateOnDate('2026-12-19', weekdayNow)).toBe(false)
  })

  it('returns nearest allowed start for a partially elapsed hour slot', () => {
    expect(
      getNearestAllowedSlotStart({
        date: '2026-12-21',
        slotStart: '10:00',
        slotEnd: '11:00',
        now: weekdayNow,
      }),
    ).toBe('10:15')
  })

  it('allows a booking that starts at the current local minute', () => {
    const result = validateBooking({
      draft: {
        date: '2026-12-21',
        start: '10:15',
        end: '11:15',
        title: 'Синк',
      },
      existing: [],
      now: weekdayNow,
    })

    expect(result).toEqual({ ok: true, title: 'Синк' })
  })

  it('returns slot start when the hour has not begun', () => {
    expect(
      getNearestAllowedSlotStart({
        date: '2026-12-21',
        slotStart: '11:00',
        slotEnd: '12:00',
        now: weekdayNow,
      }),
    ).toBe('11:00')
  })

  it('returns null when less than 30 minutes remain until 18:00', () => {
    const lateNow = new Date(2026, 11, 21, 17, 40, 0)

    expect(
      getNearestAllowedSlotStart({
        date: '2026-12-21',
        slotStart: '17:00',
        slotEnd: '18:00',
        now: lateNow,
      }),
    ).toBeNull()
  })

  it('returns nearest allowed start for the selected day', () => {
    expect(
      getNearestAllowedDayStart({
        date: '2026-12-21',
        now: weekdayNow,
      }),
    ).toBe('10:15')
    expect(
      getNearestAllowedDayStart({
        date: '2026-12-22',
        now: weekdayNow,
      }),
    ).toBe('09:00')
    expect(
      getNearestAllowedDayStart({
        date: '2026-12-21',
        now: new Date(2026, 11, 21, 8, 0, 0),
      }),
    ).toBe('09:00')
  })

  it('returns null for day creation when the date cannot start a booking', () => {
    expect(
      getNearestAllowedDayStart({
        date: '2026-12-19',
        now: weekdayNow,
      }),
    ).toBeNull()
    expect(
      getNearestAllowedDayStart({
        date: '2026-12-18',
        now: weekdayNow,
      }),
    ).toBeNull()
    expect(
      getNearestAllowedDayStart({
        date: '2026-12-21',
        now: new Date(2026, 11, 21, 17, 40, 0),
      }),
    ).toBeNull()
  })

  it('builds default slot interval of 60 minutes capped by 18:00', () => {
    expect(getSlotDefaultInterval('10:15')).toEqual({
      start: '10:15',
      end: '11:15',
    })
    expect(getSlotDefaultInterval('17:15')).toEqual({
      start: '17:15',
      end: '18:00',
    })
  })
})
