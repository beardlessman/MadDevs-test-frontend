import { describe, expect, it } from 'vitest'
import {
  compareIsoDates,
  compareTimes,
  formatIsoDate,
  formatTime,
  getLocalNowParts,
  isWeekendDate,
  parseIsoDate,
  parseTimeToMinutes,
  getCalendarMonthDays,
  shiftIsoDate,
} from './time'

describe('time', () => {
  it('parses YYYY-MM-DD as a local calendar date', () => {
    const parsed = parseIsoDate('2026-12-21')

    expect(parsed).not.toBeNull()
    expect(parsed?.getFullYear()).toBe(2026)
    expect(parsed?.getMonth()).toBe(11)
    expect(parsed?.getDate()).toBe(21)
  })

  it('rejects invalid calendar dates', () => {
    expect(parseIsoDate('2026-02-29')).toBeNull()
    expect(parseIsoDate('21-12-2026')).toBeNull()
    expect(parseIsoDate('2026-13-01')).toBeNull()
  })

  it('parses HH:mm into minutes from midnight', () => {
    expect(parseTimeToMinutes('09:00')).toBe(9 * 60)
    expect(parseTimeToMinutes('10:15')).toBe(10 * 60 + 15)
    expect(parseTimeToMinutes('18:00')).toBe(18 * 60)
  })

  it('rejects invalid times', () => {
    expect(parseTimeToMinutes('9:00')).toBeNull()
    expect(parseTimeToMinutes('24:00')).toBeNull()
    expect(parseTimeToMinutes('10:60')).toBeNull()
  })

  it('compares dates and times in chronological order', () => {
    expect(compareIsoDates('2026-12-20', '2026-12-21')).toBeLessThan(0)
    expect(compareIsoDates('2026-12-21', '2026-12-21')).toBe(0)
    expect(compareTimes('10:15', '11:00')).toBeLessThan(0)
    expect(compareTimes('11:00', '11:00')).toBe(0)
  })

  it('detects Saturday and Sunday as weekend in local time', () => {
    expect(isWeekendDate('2026-12-19')).toBe(true)
    expect(isWeekendDate('2026-12-20')).toBe(true)
    expect(isWeekendDate('2026-12-21')).toBe(false)
  })

  it('builds a Monday-first month grid of six weeks including adjacent days', () => {
    const days = getCalendarMonthDays(2026, 11)

    expect(days).toHaveLength(42)
    expect(days[0]).toBe('2026-11-30')
    expect(days[1]).toBe('2026-12-01')
    expect(days[41]).toBe('2027-01-10')
  })

  it('pads a short month to six weeks', () => {
    const days = getCalendarMonthDays(2027, 1)

    expect(days).toHaveLength(42)
    expect(days[0]).toBe('2027-02-01')
    expect(days[27]).toBe('2027-02-28')
    expect(days[41]).toBe('2027-03-14')
  })

  it('shifts a calendar date by whole days across month boundaries', () => {
    expect(shiftIsoDate('2026-12-21', 1)).toBe('2026-12-22')
    expect(shiftIsoDate('2026-12-21', -1)).toBe('2026-12-20')
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('reads local date and minute-precision time from a Date', () => {
    const now = new Date(2026, 11, 21, 10, 15, 42)

    expect(getLocalNowParts(now)).toEqual({
      date: '2026-12-21',
      time: '10:15',
    })
    expect(formatIsoDate(now)).toBe('2026-12-21')
    expect(formatTime(10 * 60 + 15)).toBe('10:15')
  })
})
