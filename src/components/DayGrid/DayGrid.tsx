import { observer } from 'mobx-react-lite'
import { getNearestAllowedSlotStart } from '../../domain/bookingRules'
import { useCalendarStore } from '../../stores/useCalendarStore'
import { BookingBlock } from '../BookingBlock/BookingBlock'
import styles from './DayGrid.module.css'

const HOUR_SLOTS = [
  ['09:00', '10:00'],
  ['10:00', '11:00'],
  ['11:00', '12:00'],
  ['12:00', '13:00'],
  ['13:00', '14:00'],
  ['14:00', '15:00'],
  ['15:00', '16:00'],
  ['16:00', '17:00'],
  ['17:00', '18:00'],
] as const

const HOUR_LABELS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']

export const DayGrid = observer(function DayGrid() {
  const store = useCalendarStore()

  return (
    <div className={styles.grid}>
      <div className={styles.labels} aria-hidden="true">
        {HOUR_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className={styles.canvas}>
        {HOUR_SLOTS.map(([start, end]) => {
          const unavailable =
            store.status !== 'ready' ||
            getNearestAllowedSlotStart({
              date: store.selectedDate,
              slotStart: start,
              slotEnd: end,
              now: store.now,
            }) === null

          return (
            <button
              key={start}
              type="button"
              className={unavailable ? `${styles.slot} ${styles.slotUnavailable}` : styles.slot}
              disabled={unavailable}
              onClick={() => {
                if (!unavailable) {
                  store.openCreateFromSlot(start, end)
                }
              }}
            >
              {start}–{end}
            </button>
          )
        })}
        {store.status === 'ready' && store.bookings.length === 0 ? (
          <p className={styles.empty} role="status">
            На этот день броней нет
          </p>
        ) : null}
        {store.status === 'ready'
          ? store.bookings.map((booking) => (
              <BookingBlock
                key={booking.id}
                booking={booking}
                onOpen={(item) => store.openEdit(item)}
              />
            ))
          : null}
      </div>
    </div>
  )
})
