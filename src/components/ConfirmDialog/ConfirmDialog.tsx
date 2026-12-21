import { observer } from 'mobx-react-lite'
import { useRef } from 'react'
import { useCalendarStore } from '../../stores/useCalendarStore'
import { useModalFocus } from '../modal/useModalFocus'
import styles from './ConfirmDialog.module.css'

export const ConfirmDialog = observer(function ConfirmDialog() {
  const store = useCalendarStore()
  const booking = store.pendingDelete
  const dialogRef = useRef<HTMLDivElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  useModalFocus({
    active: booking !== null,
    containerRef: dialogRef,
    initialFocusRef: cancelButtonRef,
    onEscape: () => store.cancelDelete(),
  })

  if (!booking) {
    return null
  }

  return (
    <div className={styles.backdrop} onClick={() => store.cancelDelete()}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        aria-describedby="confirm-delete-description"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-delete-title">Удалить бронь?</h2>
        <p id="confirm-delete-description">
          Бронь «{booking.title}» будет удалена. Это действие нельзя отменить.
        </p>
        {store.deleteErrorMessage ? (
          <p className={styles.error} role="alert">
            {store.deleteErrorMessage}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button ref={cancelButtonRef} type="button" onClick={() => store.cancelDelete()}>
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
