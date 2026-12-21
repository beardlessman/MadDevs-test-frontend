import { observer } from 'mobx-react-lite'
import { useEffect } from 'react'
import { useCalendarStore } from '../../stores/useCalendarStore'
import { BookingModal } from '../BookingModal/BookingModal'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'
import { DayGrid } from '../DayGrid/DayGrid'
import { DayHeader } from '../DayHeader/DayHeader'
import styles from './DayPage.module.css'

export const DayPage = observer(function DayPage() {
  const store = useCalendarStore()

  useEffect(() => {
    void store.loadDay()
    store.startClock()

    return () => {
      store.stopClock()
    }
  }, [store])

  return (
    <section className={styles.page} aria-labelledby="day-page-title">
      <DayHeader />
      <div className={styles.body}>
        {store.status === 'loading' ? <p className={styles.status}>Загрузка броней</p> : null}
        {store.status === 'error' ? (
          <div className={styles.error} role="alert">
            <p>{store.errorMessage}</p>
            <button type="button" onClick={() => void store.loadDay()}>
              Повторить
            </button>
          </div>
        ) : null}
        {store.status === 'ready' && store.bookings.length === 0 ? (
          <p className={styles.empty}>На этот день броней нет</p>
        ) : null}
        {store.createBlockedReason ? (
          <p className={styles.notice} role="status">
            {store.createBlockedReason}
          </p>
        ) : null}
        <DayGrid />
      </div>
      <BookingModal />
      <ConfirmDialog />
    </section>
  )
})
