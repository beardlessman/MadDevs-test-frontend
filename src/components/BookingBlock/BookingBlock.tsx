import type { Booking } from '../../domain/booking'
import { parseTimeToMinutes } from '../../domain/time'
import styles from './BookingBlock.module.css'

const DAY_START_MINUTES = 9 * 60
const DAY_SPAN_MINUTES = 9 * 60

type BookingBlockProps = {
  booking: Booking
  onOpen: (booking: Booking) => void
}

export function BookingBlock({ booking, onOpen }: BookingBlockProps) {
  const start = parseTimeToMinutes(booking.start) ?? DAY_START_MINUTES
  const end = parseTimeToMinutes(booking.end) ?? start
  const top = ((start - DAY_START_MINUTES) / DAY_SPAN_MINUTES) * 100
  const height = ((end - start) / DAY_SPAN_MINUTES) * 100

  return (
    <button
      type="button"
      className={styles.block}
      aria-label={`${booking.title}, ${booking.start}–${booking.end}`}
      style={{ top: `${top}%`, height: `${height}%` }}
      onClick={() => onOpen(booking)}
    >
      <span className={styles.title}>{booking.title}</span>
      <span className={styles.time}>
        {booking.start}–{booking.end}
      </span>
    </button>
  )
}
