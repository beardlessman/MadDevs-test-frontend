import { observer } from 'mobx-react-lite'
import { useCalendarStore } from '../../stores/useCalendarStore'
import styles from './BookingModal.module.css'

export const BookingModal = observer(function BookingModal() {
  const store = useCalendarStore()
  const modal = store.modal

  if (!modal) {
    return null
  }

  const title = modal.type === 'create' ? 'Новая бронь' : 'Редактирование брони'
  const { draft, setField } = store.form

  return (
    <div className={styles.backdrop} onClick={() => store.closeModal()}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-dialog-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            store.closeModal()
          }
        }}
      >
        <h2 id="booking-dialog-title">{title}</h2>
        <label>
          Название
          <input
            value={draft.title}
            onChange={(event) => setField('title', event.target.value)}
          />
        </label>
        <label>
          Дата
          <input
            type="date"
            value={draft.date}
            onChange={(event) => setField('date', event.target.value)}
          />
        </label>
        <label>
          Время начала
          <input
            type="time"
            value={draft.start}
            onChange={(event) => setField('start', event.target.value)}
          />
        </label>
        <label>
          Время окончания
          <input
            type="time"
            value={draft.end}
            onChange={(event) => setField('end', event.target.value)}
          />
        </label>
        <button type="button" onClick={() => store.closeModal()}>
          Закрыть
        </button>
      </div>
    </div>
  )
})
