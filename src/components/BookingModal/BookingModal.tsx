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
  const form = store.form
  const draft = form.draft
  const isSubmitting = form.submitStatus === 'submitting'
  const editingBooking =
    modal.type === 'edit'
      ? store.bookings.find((booking) => booking.id === modal.bookingId)
      : undefined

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
        <div className={styles.header}>
          <h2 id="booking-dialog-title">{title}</h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Закрыть"
            disabled={isSubmitting}
            onClick={() => store.closeModal()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12" />
              <path d="M18 6 6 18" />
            </svg>
          </button>
        </div>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            void form.submit()
          }}
        >
          <label>
            Название
            <input
              value={draft.title}
              onChange={(event) => form.setField('title', event.target.value)}
            />
          </label>
          <label>
            Дата
            <input
              type="date"
              value={draft.date}
              onChange={(event) => form.setField('date', event.target.value)}
            />
          </label>
          <label>
            Время начала
            <input
              type="time"
              value={draft.start}
              onChange={(event) => form.setField('start', event.target.value)}
            />
          </label>
          <label>
            Время окончания
            <input
              type="time"
              value={draft.end}
              onChange={(event) => form.setField('end', event.target.value)}
            />
          </label>
          {form.validationMessage ? (
            <p className={styles.error} role="alert">
              {form.validationMessage}
            </p>
          ) : null}
          {form.serverMessage ? (
            <p className={styles.error} role="alert">
              {form.serverMessage}
            </p>
          ) : null}
          <div className={styles.actions}>
            {editingBooking ? (
              <button
                type="button"
                className={styles.danger}
                disabled={isSubmitting}
                onClick={() => store.requestDelete(editingBooking)}
              >
                Удалить
              </button>
            ) : null}
            <button type="submit" className={styles.primary} disabled={isSubmitting}>
              {isSubmitting ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
})
