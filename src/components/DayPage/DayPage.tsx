import { observer } from 'mobx-react-lite'
import { useEffect } from 'react'
import { BOOKINGS_STORAGE_KEY } from '../../api/bookingRepository'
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

    const reloadOnExternalChange = (event: StorageEvent) => {
      if (event.key === BOOKINGS_STORAGE_KEY || event.key === null) {
        void store.loadDay()
      }
    }
    window.addEventListener('storage', reloadOnExternalChange)

    return () => {
      store.stopClock()
      window.removeEventListener('storage', reloadOnExternalChange)
    }
  }, [store])

  return (
    <section className={styles.page} aria-labelledby="day-page-title">
      <DayHeader />
      <div className={styles.body}>
        <DayGrid />
        {store.status === 'loading' ? (
          <div className={styles.bookBar}>
            <div className={styles.bookNotes}>
              <p className={styles.status} role="status">
                Загрузка броней
              </p>
            </div>
          </div>
        ) : null}
        {store.status === 'ready' && store.bookings.length === 0 ? (
          <div className={styles.bookBar}>
            <div className={styles.bookNotes}>
              <p className={styles.empty} role="status">
                На этот день броней нет
              </p>
            </div>
          </div>
        ) : null}
      </div>
      {store.status === 'error' ? (
        <div className={styles.error} role="alert">
          <p>{store.errorMessage}</p>
          <button type="button" onClick={() => void store.loadDay()}>
            Повторить
          </button>
        </div>
      ) : store.createPrompt ? (
        <div className={styles.error} role="alert">
          <p>{store.createPrompt}</p>
        </div>
      ) : null}
      <BookingModal />
      <ConfirmDialog />
    </section>
  )
})
