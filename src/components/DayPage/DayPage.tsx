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
        {store.status === 'loading' ? (
          <p className={styles.status} role="status">
            Загрузка броней
          </p>
        ) : null}
        <DayGrid />
      </div>
      {store.status === 'error' ? (
        <div className={styles.error} role="alert">
          <p>{store.errorMessage}</p>
          <button type="button" onClick={() => void store.loadDay()}>
            Повторить
          </button>
        </div>
      ) : null}
      <BookingModal />
      <ConfirmDialog />
    </section>
  )
})
