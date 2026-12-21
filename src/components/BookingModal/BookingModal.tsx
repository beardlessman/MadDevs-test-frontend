import { observer } from 'mobx-react-lite'
import { useRef } from 'react'
import { useCalendarStore } from '../../stores/useCalendarStore'
import { useModalFocus } from '../modal/useModalFocus'
import styles from './BookingModal.module.css'

export const BookingModal = observer(function BookingModal() {
  const store = useCalendarStore()
  const modal = store.modal
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const isConfirmOpen = store.pendingDelete !== null
  const isSubmitting = store.form.submitStatus === 'submitting'

  useModalFocus({
    active: modal !== null,
    enabled: modal !== null && !isConfirmOpen,
    containerRef: dialogRef,
    initialFocusRef: titleInputRef,
    onEscape: () => {
      if (!isSubmitting) {
        store.closeModal()
      }
    },
  })

  if (!modal) {
    return null
  }

  const title = modal.type === 'create' ? 'Новая бронь' : 'Редактирование брони'
  const form = store.form
  const draft = form.draft
  const editingBooking =
    modal.type === 'edit'
      ? store.bookings.find((booking) => booking.id === modal.bookingId)
      : undefined
  const errorMessage = form.validationMessage ?? form.serverMessage

  return (
    <div
      className={styles.backdrop}
      onClick={() => {
        if (!isSubmitting) {
          store.closeModal()
        }
      }}
    >
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-dialog-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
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
          <label htmlFor="booking-title">
            Название
            <input
              ref={titleInputRef}
              id="booking-title"
              name="title"
              autoComplete="off"
              value={draft.title}
              aria-invalid={errorMessage === 'Название обязательно'}
              aria-describedby={errorMessage ? 'booking-form-error' : undefined}
              onChange={(event) => form.setField('title', event.target.value)}
            />
          </label>
          <label htmlFor="booking-date">
            Дата
            <input
              id="booking-date"
              name="date"
              type="date"
              value={draft.date}
              onChange={(event) => form.setField('date', event.target.value)}
            />
          </label>
          <div className={styles.timeRow}>
            <label htmlFor="booking-start">
              Время начала
              <input
                id="booking-start"
                name="start"
                type="time"
                value={draft.start}
                onChange={(event) => form.setField('start', event.target.value)}
              />
            </label>
            <label htmlFor="booking-end">
              Время окончания
              <input
                id="booking-end"
                name="end"
                type="time"
                value={draft.end}
                onChange={(event) => form.setField('end', event.target.value)}
              />
            </label>
          </div>
          {errorMessage ? (
            <p id="booking-form-error" className={styles.error} role="alert">
              {errorMessage}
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
