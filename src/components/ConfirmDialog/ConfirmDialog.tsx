import { observer } from 'mobx-react-lite'
import { useCalendarStore } from '../../stores/useCalendarStore'
import styles from './ConfirmDialog.module.css'

export const ConfirmDialog = observer(function ConfirmDialog() {
  const store = useCalendarStore()
  const booking = store.pendingDelete

  if (!booking) {
    return null
  }

  return (
    <div className={styles.backdrop} onClick={() => store.cancelDelete()}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            store.cancelDelete()
          }
        }}
      >
        <h2 id="confirm-delete-title">Удалить бронь?</h2>
        <p>
          Бронь «{booking.title}» будет удалена. Это действие нельзя отменить.
        </p>
        {store.deleteErrorMessage ? (
          <p className={styles.error} role="alert">
            {store.deleteErrorMessage}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button type="button" onClick={() => store.cancelDelete()}>
            Отмена
          </button>
          <button
            type="button"
            className={styles.danger}
            onClick={() => {
              void store.confirmDelete()
            }}
          >
            Удалить бронь
          </button>
        </div>
      </div>
    </div>
  )
})
