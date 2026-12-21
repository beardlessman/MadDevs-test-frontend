const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^(\d{2}):(\d{2})$/

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function parseIsoDate(value: string): Date | null {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(year, month - 1, day)

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null
  }

  return parsed
}

export function parseTimeToMinutes(value: string): number | null {
  const match = TIME_PATTERN.exec(value)
  if (!match) {
    return null
  }

  const hours = Number(match[1])
  const minutes = Number(match[2])

  if (hours > 23 || minutes > 59) {
    return null
  }

  return hours * 60 + minutes
}

export function compareIsoDates(left: string, right: string): number {
  if (left === right) {
    return 0
  }

  return left < right ? -1 : 1
}

export function compareTimes(left: string, right: string): number {
  const leftMinutes = parseTimeToMinutes(left)
  const rightMinutes = parseTimeToMinutes(right)

  if (leftMinutes === null || rightMinutes === null) {
    throw new Error('Некорректное время для сравнения')
  }

  return leftMinutes - rightMinutes
}

export function isWeekendDate(value: string): boolean {
  const parsed = parseIsoDate(value)
  if (!parsed) {
    return false
  }

  const weekday = parsed.getDay()
  return weekday === 0 || weekday === 6
}

export function formatIsoDate(now: Date): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

export function formatTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${pad2(hours)}:${pad2(minutes)}`
}

export function getLocalNowParts(now: Date): { date: string; time: string } {
  return {
    date: formatIsoDate(now),
    time: `${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
  }
}
